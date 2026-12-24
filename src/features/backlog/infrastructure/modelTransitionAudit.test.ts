import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { assessTransition } from "./modelTransitionAudit";
import { normalizeBacklog } from "./migration";

describe("preflight de transición, no compatibilidad permanente", () => {
  it("detecta discrepancias entre misión y partida sin decidir por el usuario", () => {
    const data = createBacklogFixture();
    const activity = data.games[0];
    activity.contents.push({ ...activity.contents[0], id: "other-content", title: "Otro" });
    activity.playthroughs[0].contentId = "other-content";
    const before = structuredClone(data);
    const issues = assessTransition(data);
    expect(issues).toContainEqual(
      expect.objectContaining({
        code: "mission-journey-disagreement",
        severity: "blocking",
        fields: ["contentId"],
      })
    );
    expect(data).toEqual(before);
  });
  it("distingue contadores declarados que no se deducen de la historia", () => {
    const data = createBacklogFixture();
    data.games[1].progress.completions = 5;
    expect(assessTransition(data)).toContainEqual(
      expect.objectContaining({
        activityId: data.games[1].id,
        code: "historical-counters",
        severity: "review",
      })
    );
  });
  it("examina todos los ejemplos de perfiles sin escribirlos ni inventar una conversión", () => {
    const examples = import.meta.glob("../../../../public/examples/*.json", {
      eager: true,
      import: "default",
    });
    expect(Object.keys(examples)).toHaveLength(6);
    for (const example of Object.values(examples)) {
      const data = normalizeBacklog(example);
      const before = structuredClone(data);
      const issues = assessTransition(data);
      expect(issues.some(issue => issue.code === "historical-counters")).toBe(true);
      expect(data).toEqual(before);
    }
  });
});
