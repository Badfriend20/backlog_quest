import { describe, expect, it } from "vitest";
import type { MissionFormValue, QuestData } from "../../../shared/kernel/quest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { closeExecution, saveExecution, transitionExecution } from "./executionCommands";
import { decodeSpaceDocument } from "../infrastructure/spaceDocument";
import { encodeSpaceDocument } from "../infrastructure/spaceDocument";
import { generateSchedule } from "../../../shared/kernel/questSelectors";
import { setRelationRetired } from "./relationLifecycle";
import { executionModel } from "./executionModel";

function fixture() {
  const data = createBacklogFixture();
  const game = data.games[1];
  data.games = [{ ...game, contents: [], copies: [], playthroughs: [] }];
  data.missions = [];
  data.scheduleRules = [];
  data.scheduleOverrides = [];
  data.queue = data.queue
    .filter(item => item.gameId === game.id)
    .map(item => ({
      ...item,
      preferredCopyId: null,
      preferredDeviceId: undefined,
      preferredDevice: "",
    }));
  return data;
}
function form(data: QuestData, patch: Partial<MissionFormValue> = {}): MissionFormValue {
  return {
    gameId: data.games[0].id,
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
    ...patch,
  };
}
function reload(data: QuestData) {
  return decodeSpaceDocument(JSON.parse(JSON.stringify(encodeSpaceDocument(data))));
}
describe("recorridos canónicos desde la aplicación", () => {
  it("inicia sin relaciones y persiste un único recorrido sin espejos", () => {
    const data = saveExecution(fixture(), form(fixture()));
    const play = data.games[0].playthroughs[0];
    expect(play.execution).toMatchObject({
      id: play.id,
      state: "active",
      scope: { kind: "activity" },
    });
    expect(data.missions[0]).toMatchObject({
      id: play.id,
      playthroughId: play.id,
      copyId: "",
      contentId: "",
    });
    const encoded = encodeSpaceDocument(data);
    expect(encoded.schemaVersion).toBe(5);
    expect(encoded.activities[0]).not.toHaveProperty("playthroughs");
    expect(encoded).not.toHaveProperty("pendingConversion");
    expect(encoded.activities[0].journeys).toHaveLength(1);
    expect(reload(data).games[0].playthroughs[0].execution).toEqual(
      JSON.parse(JSON.stringify(play.execution))
    );
    expect(reload(data).missions[0]).toMatchObject({ id: play.id, playthroughId: play.id });
  });
  it("empezar uno nuevo no reusa el pausado y continuar conserva la identidad", () => {
    let data = saveExecution(fixture(), form(fixture()));
    const first = data.missions[0].id;
    data = transitionExecution(data, first, "pause");
    data = saveExecution(data, form(data, { intent: "new" }));
    const second = data.missions.find(item => item.id !== first)!;
    expect(data.games[0].playthroughs).toHaveLength(2);
    data = reload(data);
    data = saveExecution(data, form(data, { intent: "continue", journeyId: first }));
    expect(data.missions.find(item => item.id === first)?.status).toBe("active");
    data = closeExecution(data, first, {
      result: "Terminado",
      scope: "game",
      replayIntent: "no",
      copyId: "",
      device: "",
      deviceId: "",
      notes: "fin",
    });
    expect(data.missions.find(item => item.id === second.id)).toEqual(second);
    expect(data.games[0].progress.completions).toBe(1);
    expect(data.queue[0].state).toBe("active");
    expect(reload(data).games[0].progress.completions).toBe(1);
  });
  it("planifica sin inventar fecha de inicio y proyecta agenda desde el mismo id", () => {
    let data = fixture();
    data = saveExecution(
      data,
      form(data, { intent: "plan", sessions: [{ weekday: 1, slotId: "first" }] })
    );
    const mission = data.missions[0];
    expect(mission.status).toBe("planned");
    expect(data.games[0].playthroughs[0].startedAt).toBeNull();
    const document = encodeSpaceDocument(data);
    expect(document).not.toHaveProperty("pendingConversion");
    data = reload(data);
    expect(
      generateSchedule(data, new Date("2026-12-28T12:00:00"), 1)[0].missions[0].mission.id
    ).toBe(mission.id);
    data = saveExecution(
      data,
      form(data, {
        intent: "continue",
        journeyId: mission.id,
        sessions: [{ weekday: 1, slotId: "first" }],
      })
    );
    expect(data.missions[0].status).toBe("active");
    expect(data.games[0].playthroughs[0].startedAt).not.toBeNull();
  });
  it("registra pasado sin misión ni calendario ni fecha inventada", () => {
    const data = saveExecution(
      fixture(),
      form(fixture(), { intent: "past", outcome: "completed" })
    );
    expect(data.missions).toEqual([]);
    expect(data.games[0].playthroughs[0]).toMatchObject({
      startedAt: null,
      finishedAt: null,
      status: "Completado",
    });
    expect(reload(data).games[0].playthroughs[0].execution?.state).toBe("completed");
  });
  it("cambiar de acceso exige confirmar continuidad y conserva el contexto anterior", () => {
    let data = createBacklogFixture();
    const game = data.games[1];
    const copy = game.copies[0];
    game.copies.push({ ...copy, id: "other-access" });
    data = saveExecution(data, form(data, { gameId: game.id, copyId: copy.id }));
    const mission = data.missions.at(-1)!;
    const next = form(data, {
      gameId: game.id,
      intent: "continue",
      journeyId: mission.playthroughId,
      copyId: "other-access",
    });
    expect(() => saveExecution(data, next)).toThrow(/progreso/);
    const resumed = saveExecution(data, { ...next, sameProgressConfirmed: true });
    const play = executionModel(reload(resumed))
      .activities.find(item => item.id === game.id)!
      .journeys.find(item => item.id === mission.playthroughId)!;
    expect(play.context.accessId).toBe("other-access");
    expect(play.previousContexts[0].context.accessId).toBe(copy.id);
  });
  it("retira y restaura un acceso por identidad sin destruir el historial", () => {
    let data = createBacklogFixture();
    const game = data.games[1];
    const copy = game.copies[0];
    data = saveExecution(data, form(data, { gameId: game.id, copyId: copy.id }));
    const id = data.missions.at(-1)!.id;
    expect(() => setRelationRetired(data, game.id, "copy", copy.id, true)).toThrow();
    data = closeExecution(data, id, {
      result: "Terminado",
      scope: "game",
      replayIntent: "maybe",
      copyId: "",
      deviceId: "",
      device: "",
      notes: "",
    });
    data = reload(setRelationRetired(data, game.id, "copy", copy.id, true));
    const updated = data.games.find(item => item.id === game.id)!;
    expect(updated.copies[0].retired).toBe(true);
    expect(updated.playthroughs.at(-1)?.execution?.state).toBe("finished");
    expect(() => saveExecution(data, form(data, { gameId: game.id, copyId: copy.id }))).toThrow(
      /retirado/
    );
    data = setRelationRetired(data, game.id, "copy", copy.id, false);
    expect(data.games.find(item => item.id === game.id)?.copies[0]).toMatchObject({
      id: copy.id,
      retired: false,
    });
  });
});
