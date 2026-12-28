import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { assignQueueDevices } from "./queueDeviceCommands";
import { decodeSpaceDocument, serializeSpaceDocument } from "../infrastructure/spaceDocument";
import { queueAssignedContext } from "../../../shared/kernel/queueDevices";
import { buildRotationPlan } from "../../queue";

const ALTERNATE_COPY = "alternate-copy";

describe("asignación de dispositivos de Lista", () => {
  it("fija el recurso y copia explícitos sin cambiar prioridad, orden o recorridos; persiste y vuelve a automático", () => {
    const data = createBacklogFixture();
    const game = data.games[1];
    const deviceId = data.platforms[0].id;
    const copy = game.copies[0];
    game.copies.push({ ...copy, id: ALTERNATE_COPY, deviceIds: [deviceId] });
    const before = structuredClone(data);
    const next = assignQueueDevices(data, [
      {
        gameId: game.id,
        selection: { mode: "assigned", deviceId, copyId: ALTERNATE_COPY },
      },
    ]);
    const item = next.queue[1];
    expect(item).toMatchObject({
      deviceFixed: true,
      preferredDeviceId: deviceId,
      preferredCopyId: ALTERNATE_COPY,
      position: data.queue[1].position,
    });
    expect(next.games).toEqual(data.games);
    expect(next.missions).toEqual(data.missions);
    expect(data).toEqual(before);
    const restored = decodeSpaceDocument(JSON.parse(serializeSpaceDocument(next)));
    expect(restored.queue[1]).toMatchObject({
      deviceFixed: true,
      preferredDeviceId: deviceId,
      preferredCopyId: ALTERNATE_COPY,
    });
    expect(
      buildRotationPlan(restored).candidates.find(entry => entry.game.id === game.id)
    ).toMatchObject({ deviceId, copyId: ALTERNATE_COPY });
    expect(queueAssignedContext(restored, restored.games[1], restored.queue[1])).toEqual({
      accessId: ALTERNATE_COPY,
      resourceId: deviceId,
    });
    const auto = assignQueueDevices(restored, [{ gameId: game.id, selection: { mode: "auto" } }]);
    expect(auto.queue[1].deviceFixed).toBeUndefined();
    expect(auto.queue[1].preferredDeviceId).toBeUndefined();
    expect(auto.queue[1].preferredCopyId).toBeNull();
  });

  it("solo crea un vínculo si se confirma explícitamente y el canal lo permite", () => {
    const data = createBacklogFixture();
    const game = data.games[1];
    const deviceId = data.platforms[0].id;
    const copyId = game.copies[0].id;
    const before = structuredClone(data);
    const edits = [{ gameId: game.id, selection: { mode: "assigned" as const, deviceId, copyId } }];
    expect(() => assignQueueDevices(data, edits)).toThrow(/Vincula una copia/);
    const linked = assignQueueDevices(data, [
      { gameId: game.id, selection: { ...edits[0].selection, link: true } },
    ]);
    expect(linked.games[1].copies[0].deviceIds).toEqual([data.platforms[1].id, deviceId]);
    expect(data).toEqual(before);
    data.catalogs.platforms.find(
      channel => channel.id === game.copies[0].platformId
    )!.compatibleResourceIds = [data.platforms[1].id];
    expect(() =>
      assignQueueDevices(data, [
        { gameId: game.id, selection: { ...edits[0].selection, link: true } },
      ])
    ).toThrow(/no es compatible/);
  });

  it("no aplica parcialmente un grupo inválido ni recomienda una asignación inactiva", () => {
    const data = createBacklogFixture();
    const deviceId = data.platforms[0].id;
    const before = structuredClone(data);
    expect(() =>
      assignQueueDevices(
        data,
        data.games.map(game => ({
          gameId: game.id,
          selection: { mode: "assigned", deviceId },
        }))
      )
    ).toThrow(/compatible/);
    expect(data).toEqual(before);
    const game = data.games[1];
    const next = assignQueueDevices(data, [
      { gameId: game.id, selection: { mode: "assigned", deviceId: data.platforms[1].id } },
    ]);
    next.platforms[1].active = false;
    expect(
      buildRotationPlan(next).candidates.find(entry => entry.game.id === game.id)
    ).toBeUndefined();
    expect(() => serializeSpaceDocument(next)).not.toThrow();
  });
});
