// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";

const dataKey = "backlog-quest:data:v2";
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.resetModules();
});
afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
describe("protección de respaldo local", () => {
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
