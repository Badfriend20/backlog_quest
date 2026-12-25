// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveExecution } from "../application/executionCommands";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";

const dataKey = "backlog-quest:data:v2";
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
  it("guarda una partida como documento v3 y reconstruye la misión al recargar", async () => {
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
    expect(raw.schemaVersion).toBe(3);
    expect(raw.executions).toHaveLength(1);
    const id = raw.executions[0].execution.id;
    expect(raw.missions.some((item: { id: string }) => item.id === id)).toBe(false);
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
    expect(JSON.parse(localStorage.getItem(dataKey) ?? "{}").schemaVersion).toBe(2);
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
          version: 1,
          spaces: [{ name: "Principal", data: raw }],
        })
      )
    ).toBe(1);
    const imported = storage.workspaces?.().find(item => item.id !== "default");
    expect(imported?.name).toBe("Principal (2)");
    expect(
      JSON.parse(localStorage.getItem(dataKey + ":" + imported?.id) ?? "{}").games
    ).toHaveLength(initial.games.length);
    expect(localStorage.getItem(dataKey)).toBe(raw);
  });
  it("preserva los archivados, respaldos y espacios sin datos", async () => {
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    const raw = JSON.stringify(createBacklogFixture());
    const bundle = {
      format: "backlog-quest-workspaces",
      version: 1,
      spaces: [
        { name: "Archivo", archived: true, data: raw, previous: raw, demoSnapshot: raw },
        { name: "Vacío", data: null },
      ],
    };
    expect(storage.importWorkspaces?.(JSON.stringify(bundle))).toBe(2);
    const archive = storage.workspaces?.().find(item => item.name === "Archivo");
    expect(archive?.archived).toBe(true);
    expect(localStorage.getItem("backlog-quest:previous-data:v2:" + archive?.id)).toBe(raw);
    expect(localStorage.getItem("backlog-quest:demo-snapshot:v2:" + archive?.id)).toBe(raw);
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
        if (key === "backlog-quest:workspaces:v1")
          throw new DOMException("Sin espacio", "QuotaExceededError");
        original.setItem(key, value);
      },
    });
    expect(() =>
      storage.importWorkspaces?.(
        JSON.stringify({
          format: "backlog-quest-workspaces",
          version: 1,
          spaces: [{ name: "Importado", data: raw }],
        })
      )
    ).toThrow();
    expect(localStorage.getItem(dataKey)).toBe(raw);
    expect(Object.keys(original).sort()).toEqual(keysBefore);
  });
  it("guarda el espacio secundario en una clave diferente", async () => {
    const initial = createBacklogFixture();
    localStorage.setItem(dataKey, JSON.stringify(initial));
    localStorage.setItem(
      "backlog-quest:workspaces:v1",
      JSON.stringify([{ id: "otro", name: "Otro" }])
    );
    sessionStorage.setItem("backlog-quest:active-workspace:v1", "otro");
    const { browserBacklogStorage: storage } = await import("./browserBacklogStorage");
    const secondary = storage.load(initial);
    expect(secondary.games).toEqual([]);
    storage.save(secondary);
    expect(JSON.parse(localStorage.getItem(dataKey) ?? "{}").games).toEqual(initial.games);
    expect(JSON.parse(localStorage.getItem(dataKey + ":otro") ?? "{}").games).toEqual([]);
  });
});
