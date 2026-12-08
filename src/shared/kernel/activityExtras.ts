import type { Activity } from "./quest";

export function normalizeActivityExtras(game: Activity): Pick<Activity, "sessions" | "goals" | "customFields"> {
  return {
    sessions: Array.isArray(game.sessions) ? game.sessions.filter(item => item && typeof item.id === "string" && typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && Number.isFinite(item.minutes) && item.minutes > 0 && typeof item.notes === "string") : undefined,
    goals: Array.isArray(game.goals) ? game.goals.filter(item => item && typeof item.id === "string" && typeof item.title === "string" && typeof item.done === "boolean") : undefined,
    customFields: Array.isArray(game.customFields) ? game.customFields.filter(item => item && typeof item.id === "string" && typeof item.label === "string" && typeof item.value === "string") : undefined,
  };
}
