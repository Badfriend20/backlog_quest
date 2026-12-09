import type { PeriodGoal, PeriodGoalMetric, QuestData } from "./quest";
import { visibleActivity } from "./privacy";

export const PERIOD_GOAL_METRICS: { id: PeriodGoalMetric; label: string }[] = [
  { id: "minutes", label: "Minutos reales" },
  { id: "sessions", label: "Sesiones registradas" },
  { id: "completed", label: "Recorridos terminados o completados" },
];

export function validPeriodGoal(goal: PeriodGoal): boolean {
  return Boolean(
    goal &&
    typeof goal.id === "string" &&
    goal.id &&
    typeof goal.period === "string" &&
    /^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/.test(goal.period) &&
    Number(goal.period.slice(0, 4)) > 0 &&
    PERIOD_GOAL_METRICS.some(item => item.id === goal.metric) &&
    Number.isSafeInteger(goal.target) &&
    goal.target > 0
  );
}

export function normalizePeriodGoals(goals?: PeriodGoal[]): PeriodGoal[] | undefined {
  if (!Array.isArray(goals)) return undefined;
  const seen = new Set<string>();
  return goals.filter(goal => {
    if (!validPeriodGoal(goal) || seen.has(goal.id)) return false;
    seen.add(goal.id);
    return true;
  });
}

export function localGoalPeriod(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function periodGoalValue(data: QuestData, goal: PeriodGoal): number {
  const games = data.games.filter(game =>
    visibleActivity(game, !data.preferences.hidePrivateByDefault)
  );
  if (goal.metric === "completed") {
    return games
      .flatMap(game => game.playthroughs)
      .filter(
        play =>
          play.finishedAt?.startsWith(goal.period) &&
          ["Terminado", "Completado"].includes(play.status)
      ).length;
  }
  const sessions = games
    .flatMap(game => game.sessions ?? [])
    .filter(session => session.date.startsWith(goal.period));
  return goal.metric === "sessions"
    ? sessions.length
    : sessions.reduce((sum, session) => sum + session.minutes, 0);
}
