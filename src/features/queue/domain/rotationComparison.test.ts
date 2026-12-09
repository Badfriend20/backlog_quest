import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { buildRotationPlan, type RotationCandidate } from "./rotation";
import { compareRotationPlans } from "./rotationComparison";

describe("compareRotationPlans", () => {
  it("conserva los rangos y puntos de cada ranking, incluyendo entradas y salidas", () => {
    const data = createBacklogFixture();
    const sample = buildRotationPlan(data, { includePrivate: true }).candidates[0];
    expect(sample).toBeDefined();
    const candidate = (id: string, score: number): RotationCandidate => ({
      ...sample,
      game: { ...sample.game, id, title: id },
      score,
    });
    const current = [candidate("A", 50), candidate("B", 40), candidate("C", 30)];
    const simulated = [candidate("B", 60), candidate("D", 55), candidate("A", 45)];
    const before = structuredClone({ current, simulated });
    const rows = compareRotationPlans(current, simulated);
    expect(rows.map(row => row.id)).toEqual(["B", "D", "A", "C"]);
    expect(rows.map(row => [row.current?.rank, row.simulated?.rank])).toEqual([
      [2, 1],
      [undefined, 2],
      [1, 3],
      [3, undefined],
    ]);
    expect(rows[0].current?.candidate.score).toBe(40);
    expect(rows[0].simulated?.candidate.score).toBe(60);
    expect(compareRotationPlans(current, simulated, "current").map(row => row.id)).toEqual([
      "A",
      "B",
      "C",
      "D",
    ]);
    expect({ current, simulated }).toEqual(before);
  });

  it("admite rankings vacíos sin inventar posiciones ni puntuaciones", () => {
    expect(compareRotationPlans([], [])).toEqual([]);
  });
});
