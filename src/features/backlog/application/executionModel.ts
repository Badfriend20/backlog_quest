import type { Activity, Journey, Mission, QuestData } from "../../../shared/kernel/quest";
import type {
  Activity as CanonicalActivity,
  Agenda,
  Journey as CanonicalJourney,
  Scope,
  ExecutionContext,
  SlotId,
} from "../../../shared/kernel/journeyModel";
import { readCreationCatalog } from "../../../shared/kernel/creationDraft";
import { copyDeviceIds, resolveCopyPlatform } from "../../../shared/kernel/questSelectors";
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
      ...item,
      slotId: (item.slotId ?? mission?.slotId ?? "flexible") as SlotId,
    })),
  };
}

function legacyState(play: Journey, mission?: Mission): CanonicalJourney["state"] {
  if (play.status === "Completado") return "completed";
  if (play.status === "Terminado" || mission?.status === "finished") return "finished";
  if (play.status === "Abandonado" || mission?.status === "abandoned") return "abandoned";
  if (mission) return mission.status;
  if (play.status === "En curso") return "active";
  if (play.status === "Pendiente" && !play.startedAt) return "planned";
  return "paused";
}

function importJourney(
  data: QuestData,
  game: Activity,
  play: Journey,
  mission?: Mission
): CanonicalJourney {
  if (play.execution) return play.execution;
  const state = legacyState(play, mission);
  const rawContent = play.contentId || mission?.contentId;
  const content = game.contents.find(item => item.id === rawContent);
  const context: ExecutionContext = {
    accessId: play.copyId || mission?.copyId || undefined,
    resourceId: play.deviceId || mission?.activeDeviceId || undefined,
  };
  const closed = state === "finished" || state === "completed" || state === "abandoned";
  let scope: Scope = { kind: "activity" };
  if (content) scope = { kind: "content", contentId: content.id };
  else if (closed && (play.contentTitle || mission?.contentTitle))
    scope = { kind: "historical-content", title: play.contentTitle || mission!.contentTitle };
  const completion = content?.type === "dlc" ? "content" : "activity";
  const base = {
    id: play.id,
    ordinal: play.number,
    scope,
    context,
    previousContexts: [],
    startedOn: play.startedAt?.slice(0, 10) || undefined,
    notes: play.notes || mission?.notes,
    agenda: missionAgenda(data, mission),
  };
  if (!closed) return { ...base, state };
  return {
    ...base,
    state,
    endedOn: play.finishedAt?.slice(0, 10) || undefined,
    completion: state === "abandoned" ? "none" : completion,
    snapshot: {
      scopeTitle: play.contentTitle || mission?.contentTitle || game.title,
      channelName: play.platform,
      resourceName: play.device,
    },
  };
}

function legacyMissionJourney(data: QuestData, game: Activity, mission: Mission): CanonicalJourney {
  return importJourney(
    data,
    game,
    {
      id: mission.playthroughId || mission.id,
      number: Math.max(0, ...game.playthroughs.map(play => play.number)) + 1,
      status: "En curso",
      startedAt: mission.startedAt || null,
      finishedAt: mission.finishedAt,
      notes: mission.notes,
      platform: game.copies.find(copy => copy.id === mission.copyId)?.library ?? "",
      device: mission.activeDevice,
    },
    mission
  );
}

function modelActivity(data: QuestData, game: Activity): CanonicalActivity {
  const missions = data.missions.filter(item => item.gameId === game.id);
  const journeys = game.playthroughs.map(play =>
    importJourney(
      data,
      game,
      play,
      missions.find(item => item.playthroughId === play.id)
    )
  );
  for (const mission of missions) {
    if (["finished", "abandoned"].includes(mission.status)) continue;
    if (!journeys.some(item => item.id === mission.playthroughId || item.id === mission.id))
      journeys.push(legacyMissionJourney(data, game, mission));
  }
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
      channelId: resolveCopyPlatform(data.catalogs.platforms, copy.platformId, copy.library)?.id,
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
    sessions: [],
    untrackedCompletions: 0,
  };
}

export function executionModel(data: QuestData) {
  return {
    ...catalogModel(readCreationCatalog(data)),
    activities: data.games.map(game => modelActivity(data, game)),
  };
}

export function findMissionJourney(data: QuestData, missionId: string) {
  const mission = data.missions.find(item => item.id === missionId);
  requireRule(mission, "not-found", "La misión ya no existe.");
  return { activityId: mission.gameId, journeyId: mission.playthroughId || mission.id };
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
      if (
        !data.games
          .find(item => item.id === activity.id)
          ?.playthroughs.some(item => item.id === journey.id && item.execution) ||
        isClosed(journey)
      )
        continue;
      validateScope(activity, journey.scope);
      validateContext(model, activity, journey.context);
    }
  }
  return data;
}
