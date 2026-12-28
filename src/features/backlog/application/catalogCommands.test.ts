import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { buildRotationPlan } from "../../queue";
import { decodeSpaceDocument, serializeSpaceDocument } from "../infrastructure/spaceDocument";
import { updateResourcePriority } from "./catalogCommands";

function fixture() {
  const data = createBacklogFixture();
  data.catalogs.priorities = ["S", "Alta", "Media", "Baja"].map(label => ({
    id: label,
    label,
    description: label,
  }));
  return data;
}

describe("prioridad de uso de recursos", () => {
  it("reduce la puntuación sin mover, reasignar ni desactivar actividades y persiste en v5", () => {
    const data = fixture();
    const device = data.platforms[1];
    const referenceDate = "2026-12-27T12:00:00Z";
    const before = buildRotationPlan(data, { referenceDate }).candidates[0];
    const next = updateResourcePriority(data, device.id, "Baja");
    const restored = decodeSpaceDocument(JSON.parse(serializeSpaceDocument(next)));
    const after = buildRotationPlan(restored, { referenceDate }).candidates[0];

    expect(data.platforms[1].priority).toBe("Media");
    expect(restored.platforms[1]).toEqual({ ...device, priority: "Baja" });
    expect(next.platforms[0]).toBe(data.platforms[0]);
    expect(next.games).toBe(data.games);
    expect(next.queue).toBe(data.queue);
    expect(next.missions).toBe(data.missions);
    expect(next.catalogs).toBe(data.catalogs);
    expect(before.breakdown.devicePriority).toBe(3);
    expect(after.breakdown.devicePriority).toBe(0);
    expect(after.score).toBe(before.score - 3);
    expect(after.deviceId).toBe(before.deviceId);
    expect(after.game.priority).toBe(before.game.priority);
  });

  it("ignora prioridades ajenas al catálogo, recursos inexistentes y valores repetidos", () => {
    const data = fixture();
    expect(updateResourcePriority(data, data.platforms[0].id, "Inventada")).toBe(data);
    expect(updateResourcePriority(data, "missing", "Alta")).toBe(data);
    expect(updateResourcePriority(data, data.platforms[0].id, "Alta")).toBe(data);
  });
});
