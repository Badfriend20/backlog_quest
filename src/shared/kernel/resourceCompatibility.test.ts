import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { compatibleResourceIds, copyDeviceIds, selectableCopyDeviceIds } from "./questSelectors";

describe("compatibilidad canal-recurso", () => {
  it("distingue una relación sin configurar de una lista explícitamente vacía", () => {
    const data = createBacklogFixture();
    const channel = data.catalogs.platforms[0];
    expect(compatibleResourceIds(data, channel.id)).toEqual(
      data.platforms.filter(resource => resource.active).map(resource => resource.id)
    );
    channel.compatibleResourceIds = [];
    expect(compatibleResourceIds(data, channel.id)).toEqual([]);
  });

  it("no reinterpreta una selección vacía mediante el nombre histórico", () => {
    const data = createBacklogFixture();
    const copy = data.games[0].copies[0];
    expect(copyDeviceIds(data, { ...copy, deviceIds: [] })).toEqual([]);
  });

  it("no modifica la copia histórica y limita las nuevas selecciones", () => {
    const data = createBacklogFixture();
    const copy = data.games[0].copies[0];
    const channel = data.catalogs.platforms.find(item => item.id === copy.platformId)!;
    const before = structuredClone(copy);
    channel.compatibleResourceIds = [];
    expect(selectableCopyDeviceIds(data, copy)).toEqual([]);
    expect(copy).toEqual(before);
  });
});
