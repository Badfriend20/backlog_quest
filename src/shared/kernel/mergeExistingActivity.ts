import { trackedCompletions } from "./spaceRecords";
import type { Activity, QuestData } from "./quest";
import { normalize } from "./questSelectors";
import { mergeRelationAdditions } from "./mergeRelations";
export type MergeField =
  | "notes"
  | "tags"
  | "goals"
  | "customFields"
  | "measuredProgress"
  | "sessions"
  | "contents"
  | "copies"
  | "playthroughs";
export const MERGE_FIELDS: MergeField[] = [
  "notes",
  "tags",
  "goals",
  "customFields",
  "measuredProgress",
  "sessions",
  "contents",
  "copies",
  "playthroughs",
];
export type MergeChoice = "keep" | "incoming" | "append";
export type MergePlan = Partial<Record<MergeField, MergeChoice>>;
function appendUnique<T extends { id: string }>(current: T[] = [], incoming: T[] = []): T[] {
  const ids = new Set(current.map(item => item.id));
  return [...current, ...structuredClone(incoming.filter(item => !ids.has(item.id)))];
}
/** Explicit field-level merge; never reassign queue, missions, copies or journeys. */
export function mergeExistingActivity(
  current: QuestData,
  incoming: QuestData,
  activityId: string,
  plan: MergePlan
): QuestData {
  const destination = current.games.find(item => item.id === activityId);
  const source = incoming.games.find(item => item.id === activityId);
  if (!destination || !source || normalize(destination.title) !== normalize(source.title))
    throw new Error("La identidad de la actividad no coincide.");
  const patch: Partial<Activity> = mergeRelationAdditions(current, destination, source, {
    contents: plan.contents === "append",
    copies: plan.copies === "append",
    playthroughs: plan.playthroughs === "append",
  });
  if (patch.playthroughs) {
    const completions =
      destination.progress.completions +
      trackedCompletions({ ...destination, playthroughs: patch.playthroughs }) -
      trackedCompletions(destination);
    patch.progress = {
      ...destination.progress,
      completions,
      replays: Math.max(0, completions - 1),
    };
  }
  if (plan.notes === "incoming") patch.notes = source.notes;
  if (plan.tags === "incoming") patch.tags = structuredClone(source.tags);
  if (plan.tags === "append") patch.tags = [...new Set([...destination.tags, ...source.tags])];
  if (plan.goals === "incoming") patch.goals = structuredClone(source.goals ?? []);
  if (plan.goals === "append") patch.goals = appendUnique(destination.goals, source.goals);
  if (plan.customFields === "incoming")
    patch.customFields = structuredClone(source.customFields ?? []);
  if (plan.customFields === "append")
    patch.customFields = appendUnique(destination.customFields, source.customFields);
  if (plan.measuredProgress === "incoming")
    patch.measuredProgress = structuredClone(source.measuredProgress);
  if (plan.sessions === "incoming") patch.sessions = structuredClone(source.sessions ?? []);
  if (plan.sessions === "append")
    patch.sessions = appendUnique(destination.sessions, source.sessions);
  return {
    ...current,
    meta: { ...current.meta, updatedAt: new Date().toISOString() },
    games: current.games.map(item => (item.id === activityId ? { ...item, ...patch } : item)),
  };
}
