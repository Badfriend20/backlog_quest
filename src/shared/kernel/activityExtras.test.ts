import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { normalizeActivityExtras } from "./activityExtras";
describe("extensiones de actividad", () => {
  it("conserva objetivos, campos y sesiones válidas", () => {
    const game = createBacklogFixture().games[0];
    const extras = { goals: [{ id: "g", title: "Objetivo", done: false }], customFields: [{ id: "c", label: "Dificultad", value: "Alta" }], sessions: [{ id: "s", date: "2026-12-08", minutes: 45, notes: "" }] };
    expect(normalizeActivityExtras({ ...game, ...extras })).toEqual(extras);
  });
  it("descarta sesiones de duración inválida", () => {
    const game = createBacklogFixture().games[0];
    expect(normalizeActivityExtras({ ...game, sessions: [{ id: "s", date: "2026-12-08", minutes: -1, notes: "" }] }).sessions).toEqual([]);
  });
});
