import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import {
  readCreationCatalog,
  type CreationTransaction,
} from "../../../shared/kernel/creationDraft";
import { decodeSpaceDocument, encodeSpaceDocument } from "../infrastructure/spaceDocument";
import { createCatalogEntry } from "./creationCatalog";
import { applyCreationTransaction } from "./creationTransaction";
import type { Activity, QuestData } from "../../../shared/kernel/quest";

const title = "Actividad nueva";
function newActivity(data: QuestData): Activity {
  return {
    ...data.games[1],
    id: "new-activity",
    title,
    copies: [],
    contents: [],
    playthroughs: [],
    dependencies: [],
    progress: { chapter: "", completions: 0, replays: 0, lastPlayedAt: null },
  };
}
function draft(data: QuestData, activity = newActivity(data)): CreationTransaction {
  const catalog = readCreationCatalog(data);
  return {
    activity,
    originalActivity: data.games.find(game => game.id === activity.id) ?? null,
    originalCatalog: catalog,
    catalog,
  };
}
function addRelations(transaction: CreationTransaction) {
  const channel = createCatalogEntry(transaction.catalog, "channel", "Steam nuevo");
  const method = createCatalogEntry(channel.catalog, "accessMethod", "Préstamo nuevo");
  const resource = createCatalogEntry(method.catalog, "resource", "Ally nueva", channel.id);
  const copy = {
    id: "new-access",
    library: channel.name,
    platformId: channel.id,
    ownership: method.name,
    deviceIds: [resource.id],
    device: resource.name,
    status: "Disponible",
    idealSession: "Flexible",
    priority: "Media",
    crossCopyProgress: "unknown" as const,
    notes: "",
  };
  return {
    ...transaction,
    catalog: resource.catalog,
    activity: {
      ...transaction.activity,
      copies: [...transaction.activity.copies, copy],
      contents: [
        ...transaction.activity.contents,
        {
          id: "dlc",
          title: "Expansión",
          type: "dlc" as const,
          status: "not-started" as const,
          notes: "",
        },
      ],
    },
  };
}
describe("transacción de creación sobre el núcleo objetivo", () => {
  it("guarda un título mínimo y no inventa relaciones tras serializar/importar", () => {
    const data = createBacklogFixture();
    const initial = structuredClone(data);
    const next = applyCreationTransaction(data, draft(data));
    const reloaded = decodeSpaceDocument(JSON.parse(JSON.stringify(encodeSpaceDocument(next))));
    expect(reloaded.games.at(-1)).toMatchObject({
      title,
      copies: [],
      contents: [],
      playthroughs: [],
    });
    expect(reloaded.queue.at(-1)).toMatchObject({ gameId: "new-activity", preferredCopyId: null });
    expect(data).toEqual(initial);
  });

  it("confirma actividad, acceso, contenido y catálogos en una sola unidad", () => {
    const data = createBacklogFixture();
    const before = structuredClone(data);
    const transaction = addRelations(draft(data));
    const next = applyCreationTransaction(data, transaction);
    const copy = next.games.at(-1)!.copies[0];
    expect(next.catalogs.platforms.find(item => item.id === copy.platformId)?.name).toBe(
      "Steam nuevo"
    );
    expect(next.catalogs.ownership).toContain("Préstamo nuevo");
    expect(next.platforms.find(item => item.id === copy.deviceIds![0])?.name).toBe("Ally nueva");
    expect(next.games.at(-1)!.contents[0].title).toBe("Expansión");
    expect(next.missions).toEqual(data.missions);
    expect(next.games.slice(0, -1)).toEqual(data.games);
    expect(data).toEqual(before);
  });

  it("descarta las opciones recién creadas que ya no usa ninguna relación del borrador", () => {
    const data = createBacklogFixture();
    const transaction = addRelations(draft(data));
    transaction.activity = { ...transaction.activity, copies: [] };
    const next = applyCreationTransaction(data, transaction);
    expect(readCreationCatalog(next)).toEqual(readCreationCatalog(data));
    expect(next.games.at(-1)!.copies).toEqual([]);
  });

  it("reutiliza una opción por nombre y habilita explícitamente un recurso en un canal restringido", () => {
    const data = createBacklogFixture();
    const catalog = readCreationCatalog(data);
    const channel = { ...catalog.channels[0], compatibleResourceIds: [] };
    const restricted = { ...catalog, channels: [channel, ...catalog.channels.slice(1)] };
    const result = createCatalogEntry(restricted, "resource", "Dispositivo nuevo", channel.id);
    expect(result.catalog.channels[0].compatibleResourceIds).toEqual([result.id]);
    expect(restricted.channels[0].compatibleResourceIds).toEqual([]);
    const duplicate = createCatalogEntry(
      result.catalog,
      "resource",
      " dispositivo NUEVO ",
      channel.id
    );
    expect(duplicate.id).toBe(result.id);
    expect(duplicate.catalog.resources).toHaveLength(result.catalog.resources.length);
  });

  it("rechaza referencias incompatibles sin escribir cambios parciales", () => {
    const data = createBacklogFixture();
    const before = structuredClone(data);
    const transaction = addRelations(draft(data));
    const copy = transaction.activity.copies[0];
    transaction.catalog = {
      ...transaction.catalog,
      channels: transaction.catalog.channels.map(channel =>
        channel.id === copy.platformId ? { ...channel, compatibleResourceIds: [] } : channel
      ),
    };
    expect(() => applyCreationTransaction(data, transaction)).toThrow(/compatib/i);
    expect(data).toEqual(before);
  });

  it("no borra una preferencia de recurso independiente al editar otros datos", () => {
    const data = createBacklogFixture();
    const entry = data.queue.find(item => item.gameId === data.games[1].id)!;
    entry.preferredCopyId = null;
    entry.preferredDeviceId = data.platforms[0].id;
    entry.preferredDevice = data.platforms[0].name;
    const transaction = draft(data, { ...data.games[1], notes: "Nota nueva" });
    const next = applyCreationTransaction(data, {
      ...transaction,
      originalActivity: data.games[1],
    });
    expect(next.queue.find(item => item.gameId === entry.gameId)).toMatchObject({
      preferredCopyId: null,
      preferredDeviceId: entry.preferredDeviceId,
      preferredDevice: entry.preferredDevice,
    });
  });

  it("no sobrescribe una actividad ni un catálogo cambiados mientras el editor estaba abierto", () => {
    const data = createBacklogFixture();
    const transaction = addRelations(draft(data, data.games[1]));
    const changed = {
      ...data,
      games: data.games.map(game =>
        game.id === transaction.activity.id ? { ...game, notes: "Cambio externo" } : game
      ),
    };
    expect(() => applyCreationTransaction(changed, transaction)).toThrow(/actividad cambió/i);
    expect(() =>
      applyCreationTransaction(
        {
          ...data,
          catalogs: { ...data.catalogs, ownership: [...data.catalogs.ownership, "Otra"] },
        },
        transaction
      )
    ).toThrow(/catálogos cambiaron/i);
  });

  it("protege vínculos activos cuando se modifica la compatibilidad del acceso", () => {
    const data = createBacklogFixture();
    const transaction = draft(data, data.games[0]);
    transaction.activity = {
      ...transaction.activity,
      copies: transaction.activity.copies.map(copy => ({ ...copy, deviceIds: [] })),
    };
    expect(() => applyCreationTransaction(data, transaction)).toThrow(/vinculado/i);
  });

  it("rechaza cambiar catálogos ajenos a la operación y borrar relaciones con historia", () => {
    const data = createBacklogFixture();
    const transaction = draft(data, data.games[0]);
    const modified = {
      ...transaction,
      catalog: {
        ...transaction.catalog,
        resources: transaction.catalog.resources.map(resource => ({
          ...resource,
          name: "Cambio no autorizado",
        })),
      },
    };
    expect(() => applyCreationTransaction(data, modified)).toThrow(/editar recursos/i);
    const removed = { ...transaction, activity: { ...transaction.activity, copies: [] } };
    expect(() => applyCreationTransaction(data, removed)).toThrow(/historial/i);
  });

  it("permite acceso por forma sin canal ni dispositivo, o canal sin forma", () => {
    const data = createBacklogFixture();
    const transaction = addRelations(draft(data));
    const copy = transaction.activity.copies[0];
    transaction.activity = {
      ...transaction.activity,
      copies: [
        { ...copy, platformId: undefined, library: "", deviceIds: [], device: "" },
        { ...copy, id: "second-access", ownership: "", deviceIds: [], device: "" },
      ],
    };
    expect(applyCreationTransaction(data, transaction).games.at(-1)?.copies).toHaveLength(2);
  });
});
