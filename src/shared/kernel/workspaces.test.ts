import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { emptyWorkspace } from "./workspaces";

describe("espacios independientes", () => {
  it("conserva catálogos y preferencias sin copiar datos de seguimiento", () => {
    const source = createBacklogFixture();
    const workspace = emptyWorkspace(source, "Lectura");
    expect(workspace.meta.title).toBe("Lectura");
    expect(workspace.games).toEqual([]);
    expect(workspace.queue).toEqual([]);
    expect(workspace.missions).toEqual([]);
    expect(workspace.scheduleRules).toEqual([]);
    expect(workspace.activityLog).toEqual([]);
    expect(workspace.catalogs).toEqual(source.catalogs);
    expect(workspace.catalogs).not.toBe(source.catalogs);
    expect(workspace.platforms).not.toBe(source.platforms);
    expect(source.games.length).toBeGreaterThan(0);
  });
});
