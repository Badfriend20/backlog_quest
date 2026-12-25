// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { serializeSpaceDocument } from "./spaceDocument";
import { saveExecution } from "../application/executionCommands";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";

import { emptyCatalogSelection } from "../../../shared/kernel/workspaces";

const dataKey = "backlog-quest:data:v5";
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.resetModules();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});
describe("protección de respaldo local", () => {
  it("guarda una partida como documento de espacio v5 y reconstruye la misión al recargar", async () => {
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    const initial = createBacklogFixture();
    storage.load(initial);
    const data = saveExecution(initial, {
      gameId: initial.games[1].id,
      contentId: "",
      copyId: "",
      activeDevice: "",
      activeDeviceId: "",
      slotId: "flexible",
      notes: "",
      sessions: [],
      durationMin: 30,
      durationMax: 60,
      replaceOccupied: false,
    });
    storage.save(data);
    const raw = JSON.parse(localStorage.getItem(dataKey)!);
    expect(raw.schemaVersion).toBe(5);
    expect(raw.activities[1].journeys).toHaveLength(1);
    const id = raw.activities[1].journeys[0].id;
    expect(raw).not.toHaveProperty("missions");
    expect(storage.load(initial).missions.some(item => item.playthroughId === id)).toBe(true);
  });
  it("rechaza escrituras de una pestaña con datos obsoletos", async () => {
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    const initial = createBacklogFixture();
    storage.load(initial);
    storage.save(initial);
    const external = JSON.stringify({
      ...initial,
      meta: { ...initial.meta, title: "Otra pestaña" },
    });
    localStorage.setItem(dataKey, external);
    expect(() =>
      storage.save({ ...initial, meta: { ...initial.meta, title: "Cambio obsoleto" } })
    ).toThrow();
    expect(localStorage.getItem(dataKey)).toBe(external);
  });
  it("conserva el respaldo ilegible hasta una sustitución explícita", async () => {
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    localStorage.setItem(dataKey, "json inválido");
    const initial = createBacklogFixture();
    storage.load(initial);
    expect(() => storage.save(initial)).toThrow();
    expect(localStorage.getItem(dataKey)).toBe("json inválido");
    storage.replace?.(initial);
    expect(JSON.parse(localStorage.getItem(dataKey) ?? "{}").schemaVersion).toBe(5);
  });
  it("importa un conjunto como espacios nuevos y conserva el principal", async () => {
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    const initial = createBacklogFixture();
    storage.load(initial);
    storage.save(initial);
    const raw = localStorage.getItem(dataKey);
    expect(
      storage.importWorkspaces?.(
        JSON.stringify({
          format: "backlog-quest-workspaces",
          version: 5,
          spaces: [{ name: "Principal", data: raw }],
        })
      )
    ).toBe(1);
    const imported = storage.workspaces?.().find(item => item.id !== "default");
    expect(imported?.name).toBe("Principal (2)");
    expect(
      JSON.parse(localStorage.getItem(dataKey + ":" + imported?.id) ?? "{}").activities
    ).toHaveLength(initial.games.length);
    expect(localStorage.getItem(dataKey)).toBe(raw);
  });
  it("preserva los archivados, respaldos y espacios sin datos", async () => {
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    const raw = serializeSpaceDocument(createBacklogFixture());
    const bundle = {
      format: "backlog-quest-workspaces",
      version: 5,
      spaces: [
        { name: "Archivo", archived: true, data: raw, previous: raw, demoSnapshot: raw },
        { name: "Vacío", data: null },
      ],
    };
    expect(storage.importWorkspaces?.(JSON.stringify(bundle))).toBe(2);
    const archive = storage.workspaces?.().find(item => item.name === "Archivo");
    expect(archive?.archived).toBe(true);
    expect(localStorage.getItem("backlog-quest:previous-data:v5:" + archive?.id)).toBe(raw);
    expect(localStorage.getItem("backlog-quest:demo-snapshot:v5:" + archive?.id)).toBe(raw);
    expect(storage.workspaces?.().some(item => item.name === "Vacío")).toBe(true);
  });
  it("revierte una importación de espacios si no cabe el registro", async () => {
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    const initial = createBacklogFixture();
    storage.load(initial);
    storage.save(initial);
    const raw = localStorage.getItem(dataKey);
    const keysBefore = Object.keys(localStorage).sort();
    const original = localStorage;
    vi.stubGlobal("localStorage", {
      getItem: original.getItem.bind(original),
      removeItem: original.removeItem.bind(original),
      setItem(key: string, value: string) {
        if (key === "backlog-quest:workspaces:v5")
          throw new DOMException("Sin espacio", "QuotaExceededError");
        original.setItem(key, value);
      },
    });
    expect(() =>
      storage.importWorkspaces?.(
        JSON.stringify({
          format: "backlog-quest-workspaces",
          version: 5,
          spaces: [{ name: "Importado", data: raw }],
        })
      )
    ).toThrow();
    expect(localStorage.getItem(dataKey)).toBe(raw);
    expect(Object.keys(original).sort()).toEqual(keysBefore);
  });
  it("crea y abre un espacio limpio, con solo un recurso elegido, sin cambiar el origen", async () => {
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    const initial = createBacklogFixture();
    storage.load(initial);
    storage.save(initial);
    const selected = initial.platforms[0];
    const original = storage.parse(localStorage.getItem(dataKey)!);
    storage.createWorkspace?.(
      {
        name: "Lectura nueva",
        sourceId: "default",
        profile: "reading",
        customVocabulary: {},
        catalogs: { ...emptyCatalogSelection(), resourceIds: [selected.id] },
        suggestedCatalogs: false,
        appearance: false,
        planning: false,
      },
      initial
    );
    const created = storage.workspaces?.().find(item => item.name === "Lectura nueva");
    if (!created) throw new Error("No se registró el espacio nuevo.");
    expect(sessionStorage.getItem("backlog-quest:active-workspace:v5")).toBe(created.id);
    const raw = localStorage.getItem(dataKey + ":" + created.id)!;
    expect(JSON.parse(raw)).not.toHaveProperty("pendingConversion");
    expect(JSON.parse(raw).schemaVersion).toBe(5);
    expect(storage.parse(localStorage.getItem(dataKey)!).games).toEqual(original.games);
    vi.resetModules();
    const { browserBacklogStorage: reloaded } = await import("./browserBacklogStorage");
    const restored = reloaded.load(initial);
    expect(restored.meta.title).toBe(created.name);
    expect(restored.preferences.vocabularyProfile).toBe("reading");
    expect(restored.games).toEqual([]);
    expect(restored.missions).toEqual([]);
    expect(restored.catalogs.platforms).toEqual([]);
    expect(restored.platforms.map(item => item.name)).toEqual([selected.name]);
    expect(restored.platforms[0].id).not.toBe(selected.id);
  });
  it("guarda el espacio secundario en una clave diferente", async () => {
    const initial = createBacklogFixture();
    localStorage.setItem(dataKey, serializeSpaceDocument(initial));
    localStorage.setItem(
      "backlog-quest:workspaces:v5",
      JSON.stringify([{ id: "otro", name: "Otro" }])
    );
    sessionStorage.setItem("backlog-quest:active-workspace:v5", "otro");
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    const secondary = storage.load(initial);
    expect(secondary.games).toEqual([]);
    storage.save(secondary);
    expect(storage.parse(localStorage.getItem(dataKey)!).games.map(item => item.id)).toEqual(
      initial.games.map(item => item.id)
    );
    expect(JSON.parse(localStorage.getItem(dataKey + ":otro") ?? "{}").activities).toEqual([]);
  });
});
