import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { normalizePeriodGoals, periodGoalValue, validPeriodGoal } from "./periodGoals";
import type { PeriodGoal } from "./quest";

describe("objetivos por periodo", () => {
  const goal: PeriodGoal = { id: "goal", period: "2026-12", metric: "minutes", target: 90 };
  it("valida periodo y meta sin duplicar IDs", () => {
    expect(validPeriodGoal(goal)).toBe(true);
    expect(validPeriodGoal({ ...goal, period: "2026-13" })).toBe(false);
    expect(validPeriodGoal({ ...goal, period: "2026", target: 0 })).toBe(false);
    expect(normalizePeriodGoals([goal, goal])).toEqual([goal]);
  });
  it("calcula desde registros reales, respeta periodo y privacidad", () => {
    const data = createBacklogFixture();
    data.preferences.hidePrivateByDefault = true;
    data.games = [
      {
        ...data.games[0],
        private: false,
        sessions: [
          { id: "s", date: "2026-12-01", minutes: 30, notes: "" },
          { id: "s2", date: "2026-11-30", minutes: 15, notes: "" },
        ],
        playthroughs: [
          {
            id: "p",
            number: 1,
            platform: "",
            device: "",
            status: "Terminado",
            startedAt: "2026-11-01",
            finishedAt: "2026-12-01",
            notes: "",
          },
        ],
      },
      {
        ...data.games[1],
        private: true,
        sessions: [{ id: "private", date: "2026-12-01", minutes: 60, notes: "" }],
      },
    ];
    expect(periodGoalValue(data, goal)).toBe(30);
    expect(periodGoalValue(data, { ...goal, period: "2026" })).toBe(45);
    expect(periodGoalValue(data, { ...goal, metric: "sessions" })).toBe(1);
    expect(periodGoalValue(data, { ...goal, metric: "completed" })).toBe(1);
    data.preferences.hidePrivateByDefault = false;
    expect(periodGoalValue(data, goal)).toBe(90);
  });
});
