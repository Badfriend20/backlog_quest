import type { Activity, Mission, QuestData } from "../../../shared/kernel/quest";
import type {
  Activity as CanonicalActivity,
  Agenda,
  SlotId,
  QuestModel,
} from "../../../shared/kernel/journeyModel";
import { readCreationCatalog } from "../../../shared/kernel/creationDraft";
import { copyDeviceIds } from "../../../shared/kernel/questSelectors";
import { catalogModel } from "./creationCatalog";
import { requireRule, isClosed, validateScope, validateContext } from "../domain/model/rules";

const kind = { campaign: "main", dlc: "extra", replay: "custom", custom: "custom" } as const;

export function missionAgenda(data: QuestData, mission?: Mission): Agenda | undefined {
  const rule = data.scheduleRules.find(item => item.missionId === mission?.id && item.enabled);
  const exceptions = data.scheduleOverrides.filter(item => item.missionId === mission?.id);
  if (!rule?.sessions.length && !exceptions.some(item => item.action === "add")) return undefined;
  return {
    slots: (rule?.sessions ?? []).map(item => ({ ...item, slotId: item.slotId as SlotId })),
    durationMin: rule?.durationMin ?? 30,
    durationMax: rule?.durationMax ?? 60,
    exceptions: exceptions.map(item => ({
      id: item.id,
      date: item.date,
      action: item.action,
      slotId: (item.slotId ?? mission?.slotId ?? "flexible") as SlotId,
      changeId: item.changeId,
      notes: item.notes,
      durationMin: item.durationMin,
      durationMax: item.durationMax,
    })),
  };
}

function modelActivity(data: QuestData, game: Activity): CanonicalActivity {
  const journeys = game.playthroughs.map(play => {
    requireRule(
      play.execution && play.id === play.execution.id,
      "invalid",
      "Falta el recorrido canónico."
    );
    return play.execution;
  });
  return {
    id: game.id,
    title: game.title,
    archived: game.archived,
    priority: "normal",
    availability: "unknown",
    tags: game.tags,
    dependencies: game.dependencies,
    accesses: game.copies.map(copy => ({
      id: copy.id,
      retired: copy.retired,
      channelId: copy.platformId,
      accessMethodId: copy.ownership || undefined,
      allowedResourceIds: copyDeviceIds(data, copy),
    })),
    contents: game.contents.map(content => ({
      id: content.id,
      retired: content.retired,
      title: content.title,
      kind: kind[content.type],
    })),
    journeys,
    sessions: game.sessions ?? [],
    untrackedCompletions:
      game.progress.completions - journeys.filter(item => item.completion === "activity").length,
  };
}

export function executionModel(data: QuestData): QuestModel {
  return {
    ...catalogModel(readCreationCatalog(data)),
    activities: data.games.map(game => modelActivity(data, game)),
    queue: data.queue.map(item => ({
      activityId: item.gameId,
      intent:
        ({ replay: "repeat", "replay-later": "maybe" } as const)[
          item.state as "replay" | "replay-later"
        ] ?? "next",
      preferredContext:
        item.preferredCopyId || item.preferredDeviceId
          ? { accessId: item.preferredCopyId ?? undefined, resourceId: item.preferredDeviceId }
          : undefined,
      deviceFixed: item.deviceFixed,
      pinned: item.pinned,
    })),
  };
}

export function findMissionJourney(data: QuestData, missionId: string) {
  const mission = data.missions.find(item => item.id === missionId);
  requireRule(mission, "not-found", "La misión ya no existe.");
  return { activityId: mission.gameId, journeyId: mission.id };
}

/** Calendar UI edits the projected rules; absorb its explicit change into the owning execution. */
export function updateExecutionAgendas(data: QuestData): QuestData {
  return {
    ...data,
    games: data.games.map(game => ({
      ...game,
      playthroughs: game.playthroughs.map(play => {
        if (!play.execution || !["active", "planned"].includes(play.execution.state)) return play;
        const mission = data.missions.find(
          item => item.gameId === game.id && item.playthroughId === play.id
        );
        return { ...play, execution: { ...play.execution, agenda: missionAgenda(data, mission) } };
      }),
    })),
  };
}

export function protectExecutionContexts(data: QuestData) {
  const model = executionModel(data);
  for (const activity of model.activities) {
    for (const journey of activity.journeys) {
      if (isClosed(journey)) continue;
      validateScope(activity, journey.scope);
      validateContext(model, activity, journey.context);
    }
  }
  return data;
}
