// @vitest-environment happy-dom
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { normalizeBacklog } from "./migration";
import {
  addWorkspace,
  changeWorkspaceArchive,
  deleteStoredWorkspace,
  duplicateStoredWorkspace,
  emptyStoredWorkspace,
} from "./workspaceManagement";
import {
  DATA_KEY,
  DEMO_KEY,
  PREVIOUS_KEY,
  WORKSPACES_KEY,
  readWorkspaceRegistry,
  workspaceKey,
} from "./workspaceRegistry";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => vi.restoreAllMocks());

describe("administración avanzada de espacios", () => {
  it("duplica sin modificar el original y conserva las referencias dentro de cada espacio", () => {
    const data = createBacklogFixture();
    const source = addWorkspace("Lectura", data);
    duplicateStoredWorkspace(source.id, "Copia");
    const copy = readWorkspaceRegistry().find(item => item.name === "Copia")!;
    expect(copy.id).not.toBe(source.id);
    const raw = localStorage.getItem(workspaceKey(DATA_KEY, copy.id))!;
    expect(JSON.parse(raw).games).toEqual(
      JSON.parse(JSON.stringify(normalizeBacklog(data))).games
    );
    expect(JSON.parse(localStorage.getItem(workspaceKey(DATA_KEY, source.id))!).games).toEqual(
      data.games
    );
  });
  it("protege principal y activo; permite archivar, restaurar y eliminar solo archivados", () => {
    const data = createBacklogFixture();
    const source = addWorkspace("Lectura", data);
    const key = workspaceKey(DATA_KEY, source.id);
    expect(() => changeWorkspaceArchive("default", true, source.id)).toThrow();
    expect(() => changeWorkspaceArchive(source.id, true, source.id)).toThrow();
    expect(() => deleteStoredWorkspace(source.id, "default")).toThrow();
    changeWorkspaceArchive(source.id, true, "default");
    expect(readWorkspaceRegistry().find(item => item.id === source.id)?.archived).toBe(true);
    expect(localStorage.getItem(key)).not.toBeNull();
    changeWorkspaceArchive(source.id, false, "default");
    expect(readWorkspaceRegistry().find(item => item.id === source.id)?.archived).toBe(false);
    changeWorkspaceArchive(source.id, true, "default");
    deleteStoredWorkspace(source.id, "default");
    expect(readWorkspaceRegistry().find(item => item.id === source.id)).toBeUndefined();
    expect(localStorage.getItem(key)).toBeNull();
  });
  it("vacía únicamente el seleccionado y conserva el respaldo anterior", () => {
    const data = createBacklogFixture();
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    const source = addWorkspace("Lectura", data);
    const key = workspaceKey(DATA_KEY, source.id);
    const previous = localStorage.getItem(key);
    emptyStoredWorkspace(source.id, "default");
    expect(JSON.parse(localStorage.getItem(key)!).games).toEqual([]);
    expect(localStorage.getItem(workspaceKey(PREVIOUS_KEY, source.id))).toBe(previous);
    expect(localStorage.getItem(DATA_KEY)).toBe(JSON.stringify(data));
  });
  it("no destruye una demostración ni el registro cuando está corrupto", () => {
    const data = createBacklogFixture();
    const source = addWorkspace("Lectura", data);
    localStorage.setItem(workspaceKey(DEMO_KEY, source.id), JSON.stringify(data));
    expect(() => emptyStoredWorkspace(source.id, "default")).toThrow();
    expect(() => changeWorkspaceArchive(source.id, true, "default")).toThrow();
    localStorage.setItem(WORKSPACES_KEY, "corrupto");
    expect(() => addWorkspace("Otro", data)).toThrow();
    expect(localStorage.getItem(WORKSPACES_KEY)).toBe("corrupto");
  });
});
