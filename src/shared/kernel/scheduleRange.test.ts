import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { generateSchedule } from "./questSelectors";
describe("proyección mensual", () => {
  it("genera fechas del mes indicado fuera del horizonte de inicio", () => {
    const data = createBacklogFixture();
    const days = generateSchedule(data, new Date(2030, 1, 1, 12), 28);
    expect(days).toHaveLength(28);
    expect(days[0].date).toBe("2030-02-01");
    expect(days.at(-1)?.date).toBe("2030-02-28");
  });
});
