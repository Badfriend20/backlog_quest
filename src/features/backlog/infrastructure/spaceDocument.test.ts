import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { exportPartial } from "../../../shared/kernel/partialExport";
import { duplicateWorkspaceData } from "../../../shared/kernel/workspaceCopy";
import { saveExecution, closeExecution } from "../application/executionCommands";
import { updateExecutionAgendas } from "../application/executionModel";
import {
  applyCalendarChange,
  removeCalendarChange,
} from "../../../shared/kernel/calendarOverrides";
import { generateSchedule } from "../../../shared/kernel/questSelectors";
import { encodeSpaceDocument, serializeSpaceDocument } from "./spaceDocument";
import { decodeSpaceDocument } from "./spaceDocument";
import emptyDocument from "../../../data/backlog.json";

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
  it("parte de un espacio vacío, con un único formato y sin catálogos personales", () => {
    const data = decodeSpaceDocument(emptyDocument);
    expect(data.games).toEqual([]);
    expect(data.missions).toEqual([]);
    expect(data.platforms).toEqual([]);
    expect(data.catalogs.platforms).toEqual([]);
    expect(JSON.parse(serializeSpaceDocument(data))).toEqual(emptyDocument);
  });
  it.each([1, 2, 3, 4])("rechaza el formato antiguo v%s, sin migración silenciosa", version => {
    expect(() => decodeSpaceDocument({ ...emptyDocument, schemaVersion: version })).toThrow("v5");
  });
  it.each(["games", "missions", "scheduleRules", "pendingConversion"])(
    "rechaza un espejo raíz %s",
    field => {
      expect(() => decodeSpaceDocument({ ...emptyDocument, [field]: [] })).toThrow("Documento");
    }
  );
  it("no acepta etiquetas redundantes ni relaciones sin identidad válida", () => {
    const doc = encodeSpaceDocument(createBacklogFixture());
    const access = doc.activities[0].accesses[0];
    expect(() =>
      decodeSpaceDocument({
        ...doc,
        activities: [
          { ...doc.activities[0], accesses: [{ ...access, library: "Inconsistente" }] },
          ...doc.activities.slice(1),
        ],
      })
    ).toThrow("activities");
    access.channelId = "no-existe";
    expect(() => decodeSpaceDocument(doc)).toThrow();
  });
  it("rechaza identidades de recorrido repetidas", () => {
    const doc = encodeSpaceDocument(createBacklogFixture());
    doc.activities[0].journeys.push(structuredClone(doc.activities[0].journeys[0]));
    expect(() => decodeSpaceDocument(doc)).toThrow();
  });
  it("rechaza un cierre sin hechos de resultado y un activo con resultado", () => {
    const doc = encodeSpaceDocument(createBacklogFixture());
    const journey = doc.activities[0].journeys[0];
    Object.assign(journey, { state: "finished", agenda: undefined });
    expect(() => decodeSpaceDocument(doc)).toThrow("activities");
    Object.assign(journey, { state: "active", completion: "activity" });
    expect(() => decodeSpaceDocument(doc)).toThrow("activities");
  });
  it("rechaza preferencias inválidas y un total incoherente", () => {
    const doc = encodeSpaceDocument(createBacklogFixture());
    expect(() =>
      decodeSpaceDocument({ ...doc, settings: { ...doc.settings, activeView: "unknown" } })
    ).toThrow("settings");
    doc.activities[0].progress.untrackedCompletions = -1;
    expect(() => decodeSpaceDocument(doc)).toThrow("activities");
  });
  it("reconstruye los nombres desde sus catálogos y conserva el mismo documento al guardar", () => {
    const doc = encodeSpaceDocument(createBacklogFixture());
    const access = doc.activities[0].accesses[0];
    expect(access).not.toHaveProperty("library");
    expect(access).not.toHaveProperty("device");
    doc.catalogs.channels.find(channel => channel.id === access.channelId)!.name = "Nuevo canal";
    const data = decodeSpaceDocument(doc);
    expect(data.games[0].copies[0].library).toBe("Nuevo canal");
    expect(JSON.parse(serializeSpaceDocument(data))).toEqual(JSON.parse(JSON.stringify(doc)));
  });
  it("guarda cada recorrido una sola vez y deriva las terminaciones", () => {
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
    expect(doc.schemaVersion).toBe(5);
    expect(doc.activities.flatMap(activity => activity.journeys)).toHaveLength(2);
    expect(doc).not.toHaveProperty("pendingConversion");
    expect(doc).not.toHaveProperty("missions");
    expect(doc.activities[1].progress.untrackedCompletions).toBe(0);
    expect(doc.activities[1]).not.toHaveProperty("playthroughs");
    const restored = decodeSpaceDocument(JSON.parse(serializeSpaceDocument(data)));
    expect(restored.games[1].progress.completions).toBe(1);
    expect(restored.games[1].playthroughs.at(-1)?.execution?.id).toBe(mission.playthroughId);
    expect(restored.missions[0].id).toBe(initial.missions[0].id);
  });
  it.each(["first", "flexible"])("persiste una excepción en %s y permite restaurarla", slotId => {
    const initial = createBacklogFixture();
    const mission = initial.missions[0];
    const date = "2030-02-04";
    const changed = applyCalendarChange(
      initial,
      {
        date,
        missionId: mission.id,
        action: "move",
        sourceSlot: "first",
        targetDate: date,
        slotId,
        durationMin: 40,
        durationMax: 90,
        notes: "Sesión excepcional",
      },
      date
    );
    expect(changed.error).toBeUndefined();
    const data = updateExecutionAgendas(changed.data);
    const doc = JSON.parse(serializeSpaceDocument(data));
    const exceptions = doc.activities[0].journeys[0].agenda.exceptions;
    expect(exceptions).toHaveLength(2);
    expect(exceptions[0]).not.toHaveProperty("missionId");
    expect(exceptions[1]).not.toHaveProperty("missionId");
    const restored = decodeSpaceDocument(doc);
    const projected = generateSchedule(restored, new Date(date + "T12:00:00"), 1)[0].missions;
    expect(projected).toHaveLength(1);
    expect(projected[0]).toMatchObject({ slotId, durationMin: 40, durationMax: 90 });
    const undone = updateExecutionAgendas(removeCalendarChange(restored, projected[0].overrideId!));
    const original = decodeSpaceDocument(JSON.parse(serializeSpaceDocument(undone)));
    expect(original.scheduleOverrides).toEqual([]);
    expect(
      generateSchedule(original, new Date(date + "T12:00:00"), 1)[0].missions[0]
    ).toMatchObject({
      slotId: "first",
      durationMin: 30,
      durationMax: 60,
    });
  });
  it("conserva la agenda histórica al cerrar un recorrido sin proyectar nuevas sesiones", () => {
    const initial = createBacklogFixture();
    const mission = initial.missions[0];
    const closed = closeExecution(initial, mission.id, {
      result: "Terminado",
      scope: "game",
      replayIntent: "no",
      copyId: "",
      device: "",
      deviceId: "",
      notes: "",
    });
    const doc = JSON.parse(serializeSpaceDocument(closed));
    expect(doc.activities[0].journeys[0].agenda).toEqual(
      initial.games[0].playthroughs[0].execution?.agenda
    );
    const restored = decodeSpaceDocument(doc);
    expect(restored.missions).toEqual([]);
    expect(restored.scheduleRules).toEqual([]);
    expect(restored.scheduleOverrides).toEqual([]);
    expect(restored.games[0].playthroughs[0].execution?.state).toBe("finished");
  });
  it("evita exportar parcialmente una ejecución abierta sin su misión y agenda", () => {
    const initial = createBacklogFixture();
    const gameId = initial.games[1].id;
    const data = saveExecution(initial, { ...form, gameId });
    expect(() => exportPartial(data, "activities", gameId)).toThrow("Exporta el espacio completo");
    expect(decodeSpaceDocument(JSON.parse(serializeSpaceDocument(data))).missions).toHaveLength(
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
    const copy = decodeSpaceDocument(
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
