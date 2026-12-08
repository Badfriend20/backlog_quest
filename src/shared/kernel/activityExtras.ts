import type { Activity, QuestData } from "./quest";
import { validCover } from "./activityTools";
import { normalizeMeasuredProgress, validActivityField } from "./measuredActivity";

export function normalizeActivityExtras(
  game: Activity
): Pick<
  Activity,
  | "sessions"
  | "goals"
  | "customFields"
  | "favorite"
  | "archived"
  | "cover"
  | "measuredProgress"
> {
  return {
    favorite: typeof game.favorite === "boolean" ? game.favorite : undefined,
    archived: typeof game.archived === "boolean" ? game.archived : undefined,
    cover: validCover(game.cover) ? game.cover : undefined,
    sessions: Array.isArray(game.sessions)
      ? game.sessions.filter(
          item =>
            item &&
            typeof item.id === "string" &&
            typeof item.date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
            Number.isFinite(item.minutes) &&
            item.minutes > 0 &&
            typeof item.notes === "string"
        )
      : undefined,
    goals: Array.isArray(game.goals)
      ? game.goals.filter(
          item =>
            item &&
            typeof item.id === "string" &&
            typeof item.title === "string" &&
            typeof item.done === "boolean"
        )
      : undefined,
    customFields: Array.isArray(game.customFields)
      ? game.customFields.filter(validActivityField)
      : undefined,
    measuredProgress: normalizeMeasuredProgress(game.measuredProgress),
  };
}

export function updateActivityExtras(data: QuestData, game: Activity): QuestData {
  if (!data.games.some(item => item.id === game.id)) return data;
  const patch = normalizeActivityExtras(game);
  if (data.missions.some(m => m.gameId === game.id && m.status === "active"))
    patch.archived = false;
  return {
    ...data,
    meta: { ...data.meta, updatedAt: new Date().toISOString() },
    games: data.games.map(item => (item.id === game.id ? { ...item, ...patch } : item)),
  };
}
