import { describe, expect, it } from "vitest";
import type { QuestData } from "../../../shared/kernel/quest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { editActivities, duplicateActivity } from "../../../shared/kernel/activityTools";
import { buildRotationPlan } from "../../queue";
import { moveQueueToPosition, setQueuePinned } from "./backlog";
import { moveQueueGroup } from "../../../shared/kernel/queueGroup";
import { decodeSpaceDocument, serializeSpaceDocument } from "../infrastructure/spaceDocument";
import { saveExecution } from "../application/executionCommands";

function referenceData() {
  return createBacklogFixture();
}

describe("acciones coherentes de misión", () => {
  it("archiva y restaura sin modificar la cola ni el historial y bloquea activación", () => {
    const data = referenceData();
    const game = data.games[1];
    const copy = game.copies[0];
    const archived = editActivities(data, [game.id], { archived: true });
    expect(archived.queue).toBe(data.queue);
    expect(archived.missions).toBe(data.missions);
    expect(buildRotationPlan(archived).candidates.some(item => item.game.id === game.id)).toBe(
      false
    );
    expect(() =>
      saveExecution(archived, {
        gameId: game.id,
        contentId: game.contents[0].id,
        copyId: copy.id,
        activeDevice: copy.device,
        activeDeviceId: copy.deviceIds![0],
        slotId: "first",
        sessions: [],
        durationMin: 30,
        durationMax: 60,
        notes: "",
        replaceOccupied: false,
      })
    ).toThrow();
    const restored = editActivities(archived, [game.id], { archived: false });
    expect(restored.queue).toBe(data.queue);
    expect(restored.games[1].playthroughs).toBe(game.playthroughs);
  });
  it("duplica relaciones y campos con identidad nueva sin heredar historial", () => {
    const data = referenceData();
    const game = data.games[0];
    game.customFields = [{ id: "field", label: "Nivel", value: "3" }];
    game.goals = [{ id: "goal", title: "Objetivo", done: true }];
    const copy = duplicateActivity(data, game);
    expect(copy.copies[0].id).not.toBe(game.copies[0].id);
    expect(copy.contents[0].id).not.toBe(game.contents[0].id);
    expect(copy.customFields?.[0]).toMatchObject({ label: "Nivel", value: "3" });
    expect(copy.customFields?.[0].id).not.toBe("field");
    expect(copy.goals?.[0].done).toBe(false);
    expect(copy.playthroughs).toEqual([]);
  });
});

function queueFixture(length = 6): QuestData {
  const data = createBacklogFixture();
  const templateGame = data.games[1];
  const templateItem = data.queue[1];
  return {
    ...data,
    games: Array.from({ length }, (_, index) => ({
      ...structuredClone(templateGame),
      id: `game-${index + 1}`,
      title: `Actividad ${index + 1}`,
      priority: "Media",
    })),
    queue: Array.from({ length }, (_, index) => ({
      ...structuredClone(templateItem),
      gameId: `game-${index + 1}`,
      position: index + 1,
      state: index === 0 ? ("replay" as const) : ("queued" as const),
      pinned: false,
      pinnedPosition: null,
    })),
    missions: [],
    scheduleRules: [],
    activityLog: [],
  };
}

describe("moveQueueToPosition", () => {
  it("mueve a una posición exacta y conserva posiciones continuas", () => {
    const result = moveQueueToPosition(queueFixture(), "game-1", 4);

    expect(result.queue.find(item => item.gameId === "game-1")?.position).toBe(4);
    expect(result.queue.map(item => item.position).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });

  it("conserva el estado y el resto de los datos de la entrada", () => {
    const data = queueFixture();
    const original = data.queue[0];
    const result = moveQueueToPosition(data, original.gameId, 5);
    const moved = result.queue.find(item => item.gameId === original.gameId)!;

    expect(moved).toEqual({ ...original, position: 5 });
  });

  it("no mueve un elemento fijado", () => {
    const data = queueFixture();
    data.queue[0] = { ...data.queue[0], pinned: true, pinnedPosition: 1 };

    expect(moveQueueToPosition(data, "game-1", 6)).toBe(data);
  });

  it("respeta la posición de otros elementos fijados", () => {
    const data = queueFixture();
    data.queue[2] = { ...data.queue[2], pinned: true, pinnedPosition: 3 };
    const result = moveQueueToPosition(data, "game-1", 5);

    expect(result.queue.find(item => item.gameId === "game-3")?.position).toBe(3);
    expect(result.queue.map(item => item.position).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });

  it("mueve al final y normaliza posiciones fuera de límites", () => {
    const atEnd = moveQueueToPosition(queueFixture(), "game-1", 999);
    expect(atEnd.queue.find(item => item.gameId === "game-1")?.position).toBe(6);

    const atStart = moveQueueToPosition(queueFixture(), "game-6", -20);
    expect(atStart.queue.find(item => item.gameId === "game-6")?.position).toBe(1);
  });

  it("registra actividad y actualiza metadatos", () => {
    const data = queueFixture();
    const result = moveQueueToPosition(data, "game-1", 4);

    expect(result.activityLog[0]).toMatchObject({ type: "queue-moved", gameId: "game-1" });
    expect(result.meta.updatedAt).not.toBe(data.meta.updatedAt);
  });

  it("cambia naturalmente la influencia de posición en la rotación", () => {
    const data = queueFixture(2);
    const before = buildRotationPlan(data, { referenceDate: "2026-06-15" });
    const result = moveQueueToPosition(data, "game-1", 2);
    const after = buildRotationPlan(result, { referenceDate: "2026-06-15" });

    expect(before.candidates[0].game.id).toBe("game-1");
    expect(after.candidates[0].game.id).toBe("game-2");
  });
});

describe("fijar una posición manual", () => {
  it("fija el puesto real y protege contra movimientos individuales y por grupos", () => {
    const data = queueFixture();
    const item = data.queue[2];
    const fixed = setQueuePinned(data, item.gameId, true);
    expect(fixed.queue[2]).toEqual({ ...item, pinned: true, pinnedPosition: 3 });
    expect(fixed.queue.map(entry => entry.position)).toEqual(
      data.queue.map(entry => entry.position)
    );
    expect(fixed.games).toBe(data.games);
    expect(fixed.missions).toBe(data.missions);
    expect(fixed.activityLog[0]).toMatchObject({ gameId: item.gameId, type: "queue-pinned" });
    expect(moveQueueToPosition(fixed, item.gameId, 6)).toBe(fixed);
    expect(moveQueueGroup(fixed, [item.gameId], "end")).toBe(fixed);
    const moved = moveQueueToPosition(fixed, data.queue[0].gameId, 5);
    expect(moved.queue.find(entry => entry.gameId === item.gameId)?.position).toBe(3);
    const group = moveQueueGroup(fixed, [data.queue[0].gameId], "end");
    expect(group.queue.find(entry => entry.gameId === item.gameId)?.position).toBe(3);
    const released = setQueuePinned(fixed, item.gameId, false);
    expect(released.queue[2]).toEqual(item);
    expect(released.activityLog[0]).toMatchObject({ gameId: item.gameId, type: "queue-unpinned" });
    expect(
      moveQueueToPosition(released, item.gameId, 6).queue.find(
        entry => entry.gameId === item.gameId
      )?.position
    ).toBe(6);
  });

  it("persiste la posición fija y su liberación en el documento de espacio", () => {
    const data = referenceData();
    const item = data.queue[1];
    const fixed = setQueuePinned(data, item.gameId, true);
    const restored = decodeSpaceDocument(JSON.parse(serializeSpaceDocument(fixed)));
    expect(restored.queue.find(entry => entry.gameId === item.gameId)).toMatchObject({
      pinned: true,
      pinnedPosition: item.position,
      position: item.position,
    });
    const released = setQueuePinned(restored, item.gameId, false);
    const decoded = decodeSpaceDocument(JSON.parse(serializeSpaceDocument(released)));
    expect(decoded.queue.find(entry => entry.gameId === item.gameId)).toMatchObject({
      pinned: false,
      pinnedPosition: null,
      position: item.position,
    });
  });

  it("no altera la posición ni el estado y solo añade influencia de rotación cuando es elegible", () => {
    const data = queueFixture(2);
    const id = data.queue[1].gameId;
    const options = { referenceDate: "2026-06-15" };
    const fixed = setQueuePinned(data, id, true);
    const before = buildRotationPlan(data, options).candidates.find(
      candidate => candidate.game.id === id
    )!;
    const after = buildRotationPlan(fixed, options).candidates.find(
      candidate => candidate.game.id === id
    )!;
    expect(after.breakdown.manualOrder - before.breakdown.manualOrder).toBe(32);
    expect(after.item.position).toBe(before.item.position);
    expect(setQueuePinned(fixed, id, true)).toBe(fixed);
    expect(setQueuePinned(data, "missing", true)).toBe(data);
    expect(data.queue[1].pinned).toBe(false);
  });
});
