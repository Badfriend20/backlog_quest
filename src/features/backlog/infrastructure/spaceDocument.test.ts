import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { exportPartial } from "../../../shared/kernel/partialExport";
import { duplicateWorkspaceData } from "../../../shared/kernel/workspaceCopy";
import { saveExecution, closeExecution } from "../application/executionCommands";
import { encodeSpaceDocument, serializeSpaceDocument } from "./spaceDocument";
import { normalizeBacklog } from "./migration";

const form = {
  contentId: "",
  copyId: "",
  activeDevice: "",
  activeDeviceId: "",
  slotId: "flexible",
  sessions: [],
  durationMin: 30,
  durationMax: 60,
  notes: "",
  replaceOccupied: false,
};
describe("documento de espacio", () => {
  it("aísla hechos antiguos en el área de conversión y guarda el recorrido nuevo una sola vez", () => {
    const initial = createBacklogFixture();
    let data = saveExecution(initial, { ...form, gameId: initial.games[1].id });
    const mission = data.missions.at(-1)!;
    data = closeExecution(data, mission.id, {
      result: "Terminado",
      scope: "game",
      replayIntent: "no",
      copyId: "",
      device: "",
      deviceId: "",
      notes: "",
    });
    const doc = encodeSpaceDocument(data);
    expect(doc.schemaVersion).toBe(4);
    expect(doc.executions).toHaveLength(1);
    expect(doc.pendingConversion?.missions.map(item => item.id)).toEqual(
      initial.missions.map(item => item.id)
    );
    expect(doc.activities[1].progress.completionBaseline).toBe(
      initial.games[1].progress.completions
    );
    expect(doc.activities[1]).not.toHaveProperty("playthroughs");
    const restored = normalizeBacklog(JSON.parse(serializeSpaceDocument(data)));
    expect(restored.games[1].progress.completions).toBe(1);
    expect(restored.games[1].playthroughs.at(-1)?.execution?.id).toBe(mission.playthroughId);
    expect(restored.missions[0].id).toBe(initial.missions[0].id);
  });
  it("evita exportar parcialmente una ejecución abierta sin su misión y agenda", () => {
    const initial = createBacklogFixture();
    const gameId = initial.games[1].id;
    const data = saveExecution(initial, { ...form, gameId });
    expect(() => exportPartial(data, "activities", gameId)).toThrow("Exporta el espacio completo");
    expect(normalizeBacklog(JSON.parse(serializeSpaceDocument(data))).missions).toHaveLength(
      data.missions.length
    );
  });
  it("duplica un recorrido y su agenda con identidad nueva y mantiene las relaciones", () => {
    const initial = createBacklogFixture();
    const game = initial.games[1];
    const original = saveExecution(initial, {
      ...form,
      gameId: game.id,
      contentId: game.contents[0].id,
      copyId: game.copies[0].id,
      activeDeviceId: game.copies[0].deviceIds?.[0] ?? "",
      sessions: [{ weekday: 3, slotId: "flexible" }],
    });
    const copy = normalizeBacklog(
      JSON.parse(serializeSpaceDocument(duplicateWorkspaceData(original, "Copia")))
    );
    const originalMission = original.missions.at(-1)!;
    const activity = copy.games.find(item => item.title === game.title)!;
    const mission = copy.missions.find(item => item.gameId === activity.id)!;
    const play = activity.playthroughs.find(item => item.id === mission.playthroughId)!;
    expect(activity.id).not.toBe(game.id);
    expect(mission.id).not.toBe(originalMission.id);
    expect(play.execution?.scope).toMatchObject({
      kind: "content",
      contentId: activity.contents[0].id,
    });
    expect(play.execution?.context.accessId).toBe(activity.copies[0].id);
    expect(play.execution?.context.resourceId).toBe(activity.copies[0].deviceIds?.[0]);
    expect(copy.scheduleRules.some(item => item.missionId === mission.id)).toBe(true);
  });
});
