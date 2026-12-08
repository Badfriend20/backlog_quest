import type { Activity, QuestData } from "./quest";

export function normalizeActivityExtras(
  game: Activity
): Pick<Activity, "sessions" | "goals" | "customFields"> {
  return {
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
      ? game.customFields.filter(
          item =>
            item &&
            typeof item.id === "string" &&
            typeof item.label === "string" &&
            typeof item.value === "string"
        )
      : undefined,
  };
}

export function updateActivityExtras(data: QuestData, game: Activity): QuestData {
  if (!data.games.some(item => item.id === game.id)) return data;
  const patch = normalizeActivityExtras(game);
  return {
    ...data,
    meta: { ...data.meta, updatedAt: new Date().toISOString() },
    games: data.games.map(item => (item.id === game.id ? { ...item, ...patch } : item)),
  };
}
