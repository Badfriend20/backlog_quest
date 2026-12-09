import type { QuestData } from "../../../shared/kernel/quest";
import {
  localGoalPeriod,
  PERIOD_GOAL_METRICS,
  periodGoalValue,
} from "../../../shared/kernel/periodGoals";
import { CardSurface, Stack } from "../../../shared/ui";

export function PeriodGoalsSummary({ data }: { data: QuestData }) {
  const month = localGoalPeriod();
  const goals = (data.preferences.periodGoals ?? []).filter(goal => month.startsWith(goal.period));
  if (!goals.length) return null;
  return (
    <Stack>
      <h2>Objetivos del periodo</h2>
      {goals.map(goal => {
        const actual = periodGoalValue(data, goal);
        const label = PERIOD_GOAL_METRICS.find(item => item.id === goal.metric)?.label;
        return (
          <CardSurface key={goal.id}>
            <strong>
              {goal.period} · {label}
            </strong>
            <p>
              {actual} / {goal.target}
            </p>
            <progress aria-label={label} max={goal.target} value={Math.min(actual, goal.target)} />
          </CardSurface>
        );
      })}
    </Stack>
  );
}
