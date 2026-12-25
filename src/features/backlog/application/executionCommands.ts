import type {
  CompletionFormValue,
  MissionFormValue,
  QuestData,
} from "../../../shared/kernel/quest";
import type { Agenda, Journey, SlotId } from "../../../shared/kernel/journeyModel";
import {
  cancelPlannedJourney,
  changeJourneyContext,
  correctJourneyContext,
  finishJourney,
  pauseJourney,
  planJourney,
  recordPastJourney,
  resumeJourney,
  setJourneyAgenda,
  startJourney,
} from "../domain/model/journeys";
import {
  getActivity,
  getJourney,
  isClosed,
  requireRule,
  replaceActivity,
} from "../domain/model/rules";
import {
  compatibleResourceIds,
  copyDeviceIds,
  deviceLabel,
  nextGeneratedId,
} from "../../../shared/kernel/questSelectors";
import { findScheduleConflicts } from "../../../shared/kernel/schedule";
import { executionModel, findMissionJourney } from "./executionModel";
import { projectExecution } from "./executionProjection";

const today = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

function selectedJourney(data: QuestData, form: MissionFormValue, missionId?: string) {
  if (missionId) return findMissionJourney(data, missionId).journeyId;
  if (form.intent === "continue") {
    requireRule(form.journeyId, "invalid", "Elige qué recorrido quieres continuar.");
    return form.journeyId;
  }
  return undefined;
}

function agendaFromForm(form: MissionFormValue, existing?: Journey): Agenda | undefined {
  if (!form.sessions.length && !existing?.agenda?.exceptions.some(item => item.action === "add"))
    return undefined;
  return {
    slots: form.sessions.map(item => ({ ...item, slotId: item.slotId as SlotId })),
    durationMin: form.durationMin,
    durationMax: form.durationMax,
    exceptions: existing?.agenda?.exceptions ?? [],
  };
}

/** The extra resource is linked only as part of the confirmed execution save. */
function linkSelectedResource(data: QuestData, form: MissionFormValue): QuestData {
  if (!form.linkResourceToAccess) return data;
  const game = data.games.find(item => item.id === form.gameId);
  const copy = game?.copies.find(item => item.id === form.copyId);
  requireRule(
    copy && !copy.retired,
    "not-found",
    "Elige una copia disponible para vincular el dispositivo."
  );
  requireRule(
    compatibleResourceIds(data, copy.platformId).includes(form.activeDeviceId),
    "incompatible",
    "El dispositivo no es compatible con el canal de esta copia."
  );
  const deviceIds = [...new Set([...copyDeviceIds(data, copy), form.activeDeviceId])];
  return {
    ...data,
    games: data.games.map(item =>
      item.id === game!.id
        ? {
            ...item,
            copies: item.copies.map(access =>
              access.id === copy.id
                ? { ...access, deviceIds, device: deviceLabel(data, deviceIds) }
                : access
            ),
          }
        : item
    ),
  };
}

/** One transition of the canonical journey. A new intent never implicitly adopts an existing one. */
export function saveExecution(
  original: QuestData,
  form: MissionFormValue,
  missionId?: string
): QuestData {
  const selected = selectedJourney(original, form, missionId);
  const alias =
    missionId ??
    original.missions.find(item => item.gameId === form.gameId && item.playthroughId === selected)
      ?.id;
  const conflicts =
    form.intent === "past" ? [] : findScheduleConflicts(original, form.sessions, alias);
  requireRule(
    !conflicts.length || form.replaceOccupied,
    "in-use",
    "Hay franjas ocupadas. Elige otra o aplaza las misiones en conflicto."
  );
  const data = linkSelectedResource(
    conflicts.reduce(
      (current, conflict) => transitionExecution(current, conflict.id, "defer"),
      original
    ),
    form
  );
  const model = executionModel(data);
  const activity = getActivity(model, form.gameId);
  const existing = selected ? getJourney(activity, selected) : undefined;
  const id =
    selected ??
    nextGeneratedId("P", [
      ...model.activities.flatMap(item => item.journeys.map(journey => journey.id)),
      ...data.missions.map(item => item.id),
    ]);
  const context = {
    accessId: form.copyId || undefined,
    resourceId: form.activeDeviceId || undefined,
  };
  const scope = form.contentId
    ? { kind: "content" as const, contentId: form.contentId }
    : { kind: "activity" as const };
  const agenda = agendaFromForm(form, existing);
  const draft = { id, activityId: activity.id, scope, context, agenda, notes: form.notes };
  let next = model;
  if (existing) {
    requireRule(!isClosed(existing), "transition", "El recorrido ya está cerrado.");
    requireRule(
      JSON.stringify(existing.scope) === JSON.stringify(scope),
      "invalid",
      "Para otro contenido, inicia un recorrido nuevo."
    );
    const input = {
      activityId: activity.id,
      journeyId: id,
      context,
      day: today(),
      sameProgressConfirmed: form.sameProgressConfirmed,
    };
    next = setJourneyAgenda(next, activity.id, id, agenda, today());
    if (form.correctContext && missionId)
      next = correctJourneyContext(next, activity.id, id, context);
    else if (existing.state === "active") next = changeJourneyContext(next, input);
    else next = resumeJourney(next, input);
    const updated = getActivity(next, activity.id);
    next = replaceActivity(next, {
      ...updated,
      journeys: updated.journeys.map(item =>
        item.id === id ? { ...item, notes: form.notes } : item
      ),
    });
  } else if (form.intent === "past") {
    next = recordPastJourney(next, {
      ...draft,
      outcome: form.outcome ?? "finished",
      startedOn: form.startedOn || undefined,
      endedOn: form.endedOn || undefined,
      completesActivity: form.completesActivity,
    });
  } else {
    next = form.intent === "plan" ? planJourney(next, draft) : startJourney(next, draft, today());
  }
  return projectExecution(
    data,
    activity.id,
    getJourney(getActivity(next, activity.id), id),
    alias,
    form.intent === "past"
  );
}

export function transitionExecution(
  data: QuestData,
  missionId: string,
  action: "pause" | "defer" | "abandon" | "cancel"
): QuestData {
  const { activityId, journeyId } = findMissionJourney(data, missionId);
  const model = executionModel(data);
  const journey = getJourney(getActivity(model, activityId), journeyId);
  if (journey.state === "planned" && (action === "cancel" || action === "abandon")) {
    cancelPlannedJourney(model, activityId, journeyId);
    return {
      ...data,
      games: data.games.map(game =>
        game.id === activityId
          ? {
              ...game,
              playthroughs: game.playthroughs.filter(item => item.id !== journeyId),
              status: "En lista",
            }
          : game
      ),
      missions: data.missions.filter(item => item.id !== missionId),
      scheduleRules: data.scheduleRules.filter(item => item.missionId !== missionId),
      scheduleOverrides: data.scheduleOverrides.filter(item => item.missionId !== missionId),
    };
  }
  const next =
    action === "abandon"
      ? finishJourney(model, { activityId, journeyId, day: today(), outcome: "abandoned" })
      : pauseJourney(model, activityId, journeyId, action === "defer");
  return projectExecution(
    data,
    activityId,
    getJourney(getActivity(next, activityId), journeyId),
    missionId
  );
}

export function closeExecution(
  data: QuestData,
  missionId: string,
  form: CompletionFormValue
): QuestData {
  const { activityId, journeyId } = findMissionJourney(data, missionId);
  const model = executionModel(data);
  const journey = getJourney(getActivity(model, activityId), journeyId);
  // Context changes belong to "continuar/editar", not a surprise during completion.
  requireRule(!isClosed(journey), "transition", "El recorrido ya está cerrado.");
  const next = finishJourney(model, {
    activityId,
    journeyId,
    day: today(),
    outcome: form.result === "Completado" ? "completed" : "finished",
    completesActivity: form.scope === "game",
    notes: form.notes || journey.notes,
  });
  const result = projectExecution(
    data,
    activityId,
    getJourney(getActivity(next, activityId), journeyId),
    missionId
  );
  if (
    result.missions.some(
      item =>
        item.gameId === activityId &&
        ["active", "planned", "paused", "deferred"].includes(item.status)
    )
  )
    return result;
  if (journey.scope.kind === "content" && form.scope !== "game") return result;
  const states = { yes: "replay", maybe: "replay-later", no: "archived" } as const;
  const state = states[form.replayIntent];
  return {
    ...result,
    queue: result.queue.map(item =>
      item.gameId === activityId ? { ...item, state, replayIntent: form.replayIntent } : item
    ),
  };
}
