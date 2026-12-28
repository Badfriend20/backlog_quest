import type { Activity, Id, QuestModel, QueueEntry } from "./model";
import { getActivity, isClosed, isScheduled, requireRule, validateContext } from "./rules";

/** The mission cards use the same canonical journey. No duplicate persisted mission. */
export function selectMissions(model: QuestModel) {
  return model.activities.flatMap(activity =>
    activity.journeys.filter(isScheduled).map(journey => ({ activityId: activity.id, journey }))
  );
}

export function selectHistory(model: QuestModel) {
  return model.activities.flatMap(activity =>
    activity.journeys.filter(isClosed).map(journey => ({ activityId: activity.id, journey }))
  );
}

export function activityMetrics(activity: Activity) {
  const completedJourneys = activity.journeys.filter(
    journey => isClosed(journey) && journey.completion !== "none"
  );
  const completions =
    activity.untrackedCompletions +
    completedJourneys.filter(journey => journey.completion === "activity").length;
  return {
    completions,
    repetitions: Math.max(0, completions - 1),
    completedJourneys: completedJourneys.length,
    sessions: activity.sessions.length,
    minutes: activity.sessions.reduce((total, session) => total + session.minutes, 0),
  };
}

export function queueDisplayState(model: QuestModel, entry: QueueEntry, day?: string) {
  const activity = getActivity(model, entry.activityId);
  if (activity.archived) return "archived";
  if (activity.journeys.some(journey => journey.state === "active")) return "active";
  if (activity.journeys.some(journey => journey.state === "planned")) return "planned";
  if (activity.journeys.some(journey => journey.state === "deferred")) return "deferred";
  if (activity.journeys.some(journey => journey.state === "paused")) return "paused";
  if (activity.availability === "wanted") return "wishlist";
  if (day && activity.availableFrom && activity.availableFrom > day) return "future";
  if (activity.dependencies.some(id => activityMetrics(getActivity(model, id)).completions === 0))
    return "blocked";
  return entry.intent;
}

export function setQueuePreference(
  model: QuestModel,
  activityId: Id,
  patch: Partial<Omit<QueueEntry, "activityId">>
): QuestModel {
  const activity = getActivity(model, activityId);
  requireRule(
    model.queue.some(item => item.activityId === activityId),
    "not-found",
    "Actividad fuera de la lista."
  );
  if (patch.preferredContext) validateContext(model, activity, patch.preferredContext);
  const current = model.queue.find(item => item.activityId === activityId)!;
  const next = { ...current, ...patch };
  requireRule(
    !next.deviceFixed || next.preferredContext?.resourceId,
    "invalid",
    "Elige un dispositivo para la asignación."
  );
  return {
    ...model,
    queue: model.queue.map(entry =>
      entry.activityId === activityId ? { ...entry, ...structuredClone(patch) } : entry
    ),
  };
}

/** Array order is canonical; pinned entries retain their position. */
export function moveQueueEntry(model: QuestModel, activityId: Id, destination: number): QuestModel {
  requireRule(
    Number.isInteger(destination) && destination >= 0 && destination < model.queue.length,
    "invalid",
    "Posición de lista inválida."
  );
  const entry = model.queue.find(item => item.activityId === activityId);
  requireRule(entry, "not-found", "Actividad fuera de la lista.");
  requireRule(!entry.pinned, "in-use", "Desancla la actividad antes de moverla.");
  requireRule(!model.queue[destination].pinned, "in-use", "La posición está anclada.");
  const free = model.queue.filter(item => !item.pinned && item.activityId !== activityId);
  const freeIndex = model.queue.slice(0, destination).filter(item => !item.pinned).length;
  free.splice(freeIndex, 0, entry);
  let cursor = 0;
  return { ...model, queue: model.queue.map(item => (item.pinned ? item : free[cursor++])) };
}
