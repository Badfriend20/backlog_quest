import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { normalizeActivityExtras, updateActivityExtras } from "./activityExtras";
describe("extensiones de actividad", () => {
  it("conserva objetivos, campos y sesiones válidas", () => {
    const game = createBacklogFixture().games[0];
    const extras = {
      goals: [{ id: "g", title: "Objetivo", done: false }],
      customFields: [{ id: "c", label: "Dificultad", value: "Alta" }],
      sessions: [{ id: "s", date: "2026-12-08", minutes: 45, notes: "" }],
    };
    expect(normalizeActivityExtras({ ...game, ...extras })).toEqual(extras);
  });
  it("actualiza exclusivamente las extensiones sin reescribir los datos vinculados", () => {
    const data = createBacklogFixture();
    const game = data.games[0];
    const result = updateActivityExtras(data, {
      ...game,
      title: "No sobrescribir",
      goals: [{ id: "g", title: "Objetivo", done: false }],
    });
    expect(result.games[0].title).toBe(game.title);
    expect(result.games[0].goals).toHaveLength(1);
    expect(result.queue).toBe(data.queue);
    expect(result.missions).toBe(data.missions);
    expect(result.games[1]).toBe(data.games[1]);
  });
  it("descarta sesiones de duración inválida", () => {
    const game = createBacklogFixture().games[0];
    expect(
      normalizeActivityExtras({
        ...game,
        sessions: [{ id: "s", date: "2026-12-08", minutes: -1, notes: "" }],
      }).sessions
    ).toEqual([]);
  });
});
