import type {
  Activity,
  Journey,
  Mission,
  QuestData,
  QueueState,
} from "../../../shared/kernel/quest";
import type { Journey as CanonicalJourney } from "../../../shared/kernel/journeyModel";
import { isClosed, isScheduled } from "../domain/model/rules";
import { deviceName, nextGeneratedId } from "../../../shared/kernel/questSelectors";

const labels = {
  planned: "Planificado",
  active: "En curso",
  paused: "Pausado",
  deferred: "Aplazado",
  finished: "Terminado",
  completed: "Completado",
  abandoned: "Abandonado",
};

export function projectPlay(data: QuestData, game: Activity, execution: CanonicalJourney): Journey {
  const { scope, context } = execution;
  const content =
    scope.kind === "content" ? game.contents.find(item => item.id === scope.contentId) : undefined;
  const copy = game.copies.find(item => item.id === context.accessId);
  const snapshot = isClosed(execution) ? execution.snapshot : undefined;
  return {
    id: execution.id,
    number: execution.ordinal,
    execution,
    status: labels[execution.state],
    contentId: scope.kind === "content" ? scope.contentId : undefined,
    contentTitle: snapshot?.scopeTitle ?? content?.title ?? game.title,
    contentType: content?.type,
    copyId: context.accessId ?? undefined,
    platform: snapshot?.channelName ?? copy?.library ?? "",
    deviceId: context.resourceId ?? undefined,
    device:
      snapshot?.resourceName ?? (context.resourceId ? deviceName(data, context.resourceId) : ""),
    startedAt: execution.startedOn ?? null,
    finishedAt: isClosed(execution) ? (execution.endedOn ?? null) : null,
    notes: execution.notes ?? "",
  };
}

export function missionProjection(
  game: Activity,
  play: Journey,
  execution: CanonicalJourney,
  id: string
): Mission {
  return {
    id,
    gameId: game.id,
    contentId: play.contentId ?? "",
    contentTitle: play.contentTitle ?? game.title,
    contentType: play.contentType ?? "custom",
    copyId: play.copyId ?? "",
    activeDeviceId: play.deviceId,
    activeDevice: play.device,
    slotId: execution.agenda?.slots[0]?.slotId ?? "flexible",
    status: execution.state === "completed" ? "finished" : execution.state,
    playthroughId: execution.id,
    scheduleRuleId:
      isScheduled(execution) && execution.agenda?.slots.length ? `agenda-${id}` : null,
    startedAt: play.startedAt ?? "",
    finishedAt: play.finishedAt,
    notes: play.notes,
  };
}

export function projectAgenda(data: QuestData, execution: CanonicalJourney, mission: Mission) {
  const agenda = isScheduled(execution) ? execution.agenda : undefined;
  return {
    scheduleRules: [
      ...data.scheduleRules.filter(item => item.missionId !== mission.id),
      ...(agenda?.slots.length
        ? [
            {
              id: mission.scheduleRuleId!,
              missionId: mission.id,
              sessions: agenda.slots,
              enabled: true,
              durationMin: agenda.durationMin,
              durationMax: agenda.durationMax,
            },
          ]
        : []),
    ],
    scheduleOverrides: [
      ...data.scheduleOverrides.filter(item => item.missionId !== mission.id),
      ...(agenda?.exceptions.map(item => ({
        ...item,
        missionId: mission.id,
        notes: item.notes ?? "",
      })) ?? []),
    ],
  };
}

/** Runtime projections. Only the touched execution changes; unrelated facts remain intact. */
export function projectExecution(
  data: QuestData,
  activityId: string,
  execution: CanonicalJourney,
  missionId?: string,
  historyOnly = false
): QuestData {
  const game = data.games.find(item => item.id === activityId)!;
  const play = projectPlay(data, game, execution);
  const previous = game.playthroughs.find(item => item.id === execution.id);
  const playthroughs = [...game.playthroughs.filter(item => item.id !== execution.id), play];
  const count =
    Number(isClosed(execution) && execution.completion === "activity") -
    Number(
      (previous?.execution &&
        isClosed(previous.execution) &&
        previous.execution.completion === "activity") ||
        false
    );
  const completed = game.progress.completions + count;
  const active =
    playthroughs.some(item => item.status === "En curso") ||
    data.missions.some(
      item =>
        item.gameId === activityId &&
        item.playthroughId !== execution.id &&
        item.id !== missionId &&
        item.status === "active"
    );
  const otherStates = playthroughs
    .filter(item => item.id !== execution.id)
    .map(item => item.status);
  const queueState = queueStatus(active, execution, otherStates);
  const state = queueState === "active" ? "En curso" : labels[execution.state];
  const completion = isClosed(execution) ? execution.completion : undefined;
  const latestPlayed =
    [
      game.progress.lastPlayedAt,
      execution.startedOn,
      isClosed(execution) ? execution.endedOn : undefined,
    ]
      .filter((item): item is string => Boolean(item))
      .sort()
      .at(-1) ?? null;
  const updated = {
    ...game,
    playthroughs,
    contents: game.contents.map(item => {
      if (item.id !== play.contentId) return item;
      const states = playthroughs.filter(row => row.contentId === item.id).map(row => row.status);
      return { ...item, status: contentStatus(states, item.status) };
    }),
    status:
      (historyOnly && active) || (completion !== undefined && completion !== "activity" && !active)
        ? game.status
        : state,
    progress: {
      ...game.progress,
      completions: completed,
      replays: Math.max(0, completed - 1),
      lastPlayedAt: latestPlayed,
    },
  };
  const base = {
    ...data,
    games: data.games.map(item => (item.id === activityId ? updated : item)),
    activityLog: [
      {
        id: nextGeneratedId(
          "A",
          data.activityLog.map(item => item.id)
        ),
        type: `journey-${execution.state}`,
        at: new Date().toISOString(),
        gameId: activityId,
        missionId: historyOnly ? null : (missionId ?? execution.id),
        description: `${game.title} · #${execution.ordinal} · ${labels[execution.state]}`,
      },
      ...data.activityLog,
    ].slice(0, 200),
    meta: { ...data.meta, updatedAt: new Date().toISOString() },
  };
  if (historyOnly || isClosed(execution))
    return {
      ...base,
      missions: data.missions.filter(item => item.id !== execution.id),
      scheduleRules: data.scheduleRules.filter(item => item.missionId !== execution.id),
      scheduleOverrides: data.scheduleOverrides.filter(item => item.missionId !== execution.id),
      queue: historyOnly
        ? data.queue
        : data.queue.map(item =>
            item.gameId === activityId ? { ...item, state: queueState } : item
          ),
    };
  const id = execution.id;
  const mission = missionProjection(game, play, execution, id);
  return {
    ...base,
    ...projectAgenda(data, execution, mission),
    missions: [...data.missions.filter(item => item.id !== id), mission],
    queue: data.queue.map(item =>
      item.gameId === activityId ? { ...item, state: queueState } : item
    ),
    meta: { ...data.meta, updatedAt: new Date().toISOString() },
  };
}

function queueStatus(active: boolean, execution: CanonicalJourney, others: string[]): QueueState {
  if (active) return "active";
  if (execution.state === "planned" || others.includes("Planificado")) return "queued";
  if (execution.state === "deferred" || others.includes("Aplazado")) return "deferred";
  if (execution.state === "paused" || others.includes("Pausado")) return "paused";
  return "queued";
}

function contentStatus(
  states: string[],
  fallback: Activity["contents"][number]["status"]
): Activity["contents"][number]["status"] {
  if (states.includes("En curso")) return "active";
  if (states.includes("Completado")) return "completed";
  if (states.includes("Terminado")) return "finished";
  if (states.some(item => ["Pausado", "Aplazado"].includes(item))) return "paused";
  if (states.includes("Abandonado")) return "abandoned";
  return fallback;
}
