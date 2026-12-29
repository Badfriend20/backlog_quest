import { describe, expect, it } from "vitest";
import {
  addSpace,
  applyImport,
  archiveSpace,
  clearSpace,
  deleteArchivedSpace,
  copySpace,
  createActivity,
  exportSpace,
  newSpace,
  previewImport,
  profileCapabilities,
  setCapabilities,
  switchSpace,
} from "./commands";
import { activeSpace, assertWorkspace, emptyWorkspace, WorkspaceError } from "./workspace";
import type { Workspace, WorkspaceContent, Repository } from "./workspace";
import type { SpaceDocument, Profile } from "../domain/model";
import { validateDocument } from "../domain/validate";
import gaming from "../../../docs/transformation/contract/examples/02-gaming.json";

// Contract double, not a claim of browser IndexedDB coverage. Real adapter runs in browser gate.
class MemoryRepository implements Repository {
  private current = emptyWorkspace();
  private previous: Workspace | null = null;
  fail = false;
  async load() {
    return structuredClone(this.current);
  }
  async recovery() {
    return structuredClone(this.previous);
  }
  async commit(rev: number, content: WorkspaceContent) {
    if (rev !== this.current.revision) throw new WorkspaceError("conflict", "stale");
    const next = { ...structuredClone(content), revision: rev + 1 };
    assertWorkspace(next);
    if (this.fail) throw new WorkspaceError("storage", "quota");
    this.previous = this.current;
    this.current = next;
    return this.load();
  }
  async restore(rev: number) {
    if (!this.previous) throw Error("no backup");
    return this.commit(rev, this.previous);
  }
}
describe("workspace commands and repository contract", () => {
  for (const p of Object.keys(profileCapabilities) as Profile[])
    it("clean " + p, () => {
      const d = newSpace("Nuevo", p);
      expect(d.activities).toEqual([]);
      expect(d.catalogs.resources).toEqual([]);
      expect(d.settings.capabilities).toEqual(profileCapabilities[p]);
      validateDocument(d);
    });
  it("creates, reloads, exports, imports, and keeps spaces independent", async () => {
    const repo = new MemoryRepository();
    let w = await repo.load();
    w = await repo.commit(w.revision, addSpace(w, newSpace("Leer", "reading")));
    const reader = w.activeSpaceId!;
    w = await repo.commit(w.revision, createActivity(w, "Un libro"));
    expect(activeSpace(await repo.load())?.activities[0].title).toBe("Un libro");
    const exported = exportSpace(w, false);
    w = await repo.commit(w.revision, addSpace(w, newSpace("Jugar", "gaming")));
    expect(activeSpace(w)?.activities).toHaveLength(0);
    expect(() => applyImport(w, previewImport(JSON.stringify(exported), w), "preserve")).toThrow();
    w = await repo.commit(
      w.revision,
      applyImport(w, previewImport(JSON.stringify(exported), w), "copies")
    );
    expect(w.spaces).toHaveLength(3);
    expect(w.spaces[2].activities[0].id).not.toBe(w.spaces[0].activities[0].id);
    w = await repo.commit(w.revision, switchSpace(w, reader));
    expect(activeSpace(w)?.activities).toHaveLength(1);
    w = await repo.commit(w.revision, archiveSpace(w, reader, true));
    expect(w.activeSpaceId).not.toBe(reader);
    w = await repo.commit(w.revision, archiveSpace(w, reader, false));
    expect(w.spaces[0].space.archived).toBe(false);
    const fresh = new MemoryRepository();
    const empty = await fresh.load();
    const all = exportSpace(w, true);
    const restored = await fresh.commit(
      0,
      applyImport(empty, previewImport(JSON.stringify(all), empty), "preserve")
    );
    expect(restored.spaces).toEqual(w.spaces);
  });
  it("protects destructive actions and preserves isolated spaces and settings", async () => {
    const repo = new MemoryRepository();
    let w = await repo.commit(
      0,
      addSpace(emptyWorkspace(), copySpace(gaming as SpaceDocument, "A", "complete"))
    );
    const a = activeSpace(w)!;
    w = await repo.commit(w.revision, addSpace(w, newSpace("B", "generic")));
    const b = activeSpace(w)!;
    expect(() => clearSpace(w, a.space.id, "A")).toThrow(/activo/);
    expect(() => deleteArchivedSpace(w, b.space.id, "B")).toThrow(/Archiva/);
    w = await repo.commit(w.revision, switchSpace(w, a.space.id));
    expect(() => clearSpace(w, a.space.id, "a")).toThrow(/coincide/);
    w = await repo.commit(w.revision, clearSpace(w, a.space.id, "A"));
    expect(activeSpace(w)?.activities).toEqual([]);
    expect(activeSpace(w)?.planning.queue).toEqual([]);
    expect(activeSpace(w)?.events).toEqual([]);
    expect(activeSpace(w)?.settings).toEqual(a.settings);
    expect(activeSpace(w)?.catalogs).toEqual(a.catalogs);
    expect(w.spaces[1]).toEqual(b);
    expect((await repo.recovery())?.spaces[0].activities).toEqual(a.activities);
    w = await repo.commit(w.revision, archiveSpace(w, a.space.id, true));
    expect(() => deleteArchivedSpace(w, a.space.id, "wrong")).toThrow(/coincide/);
    w = await repo.commit(w.revision, deleteArchivedSpace(w, a.space.id, "A"));
    expect(w.spaces).toEqual([b]);
    expect(w.activeSpaceId).toBe(b.space.id);
  });
  it("quota, corrupt write, stale revision, and undo do not silently overwrite", async () => {
    const repo = new MemoryRepository();
    const w = await repo.commit(0, addSpace(emptyWorkspace(), newSpace("A", "generic")));
    repo.fail = true;
    await expect(repo.commit(1, createActivity(w, "B"))).rejects.toThrow("quota");
    expect(await repo.load()).toEqual(w);
    repo.fail = false;
    await expect(repo.commit(0, createActivity(w, "C"))).rejects.toThrow("stale");
    await expect(repo.commit(1, { ...w, activeSpaceId: "wrong" })).rejects.toThrow();
    expect(await repo.load()).toEqual(w);
    const work = await repo.commit(1, createActivity(w, "Saved"));
    expect(activeSpace(work)?.activities).toHaveLength(1);
    const back = await repo.restore(2);
    expect(back.revision).toBe(3);
    expect(activeSpace(back)?.activities).toEqual([]);
  });
  it("reidentifies all references in a complex space without modifying historical labels", () => {
    const original = validateDocument(gaming) as SpaceDocument;
    const clone = copySpace(original, "Copia completa", "complete");
    validateDocument(clone);
    expect(clone.space.id).not.toBe(original.space.id);
    expect(clone.catalogs.resources[0].id).not.toBe(original.catalogs.resources[0].id);
    expect(clone.activities[0].executions[0].snapshot?.activityTitle).toBe(
      original.activities[0].executions[0].snapshot?.activityTitle
    );
    const cats = copySpace(original, "Solo catálogos", "catalogs");
    validateDocument(cats);
    expect(cats.activities).toEqual([]);
    expect(cats.events).toEqual([]);
    expect(cats.catalogs.resources.length).toBe(original.catalogs.resources.length);
    expect(gaming).toEqual(original);
  });
  it("does not lose data when capabilities are hidden", () => {
    const original = validateDocument(gaming) as SpaceDocument;
    const w = { revision: 1, spaces: [original], activeSpaceId: original.space.id };
    const changed = setCapabilities(w, original.space.id, []);
    expect(changed.spaces[0].activities).toEqual(original.activities);
    expect(changed.spaces[0].catalogs).toEqual(original.catalogs);
  });
  it("preview is read-only and revision-bound, replace explicit", () => {
    const initial = emptyWorkspace();
    const w = { ...addSpace(initial, newSpace("A", "generic")), revision: 1 };
    const input = JSON.stringify(exportSpace(w, false));
    const p = previewImport(input, w);
    expect(p.collisions).toHaveLength(1);
    expect(() => applyImport({ ...w, revision: 2 }, p, "replace")).toThrow();
    expect(applyImport(w, p, "replace").spaces).toHaveLength(1);
    expect(() => previewImport('{"schemaVersion":5}', w)).toThrow();
    expect(() => createActivity(w, "  ")).toThrow();
  });
  it("validates a synthetic large library with linear identities", () => {
    const d = newSpace("Big", "generic");
    d.activities = Array.from({ length: 5000 }, (_, i) => ({
      id: "activity-" + i,
      title: "Activity " + i,
      priority: "normal",
      availability: "unrestricted",
      parts: [],
      accesses: [],
      executions: [],
      sessions: [],
    }));
    const start = performance.now();
    validateDocument(d);
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

describe("B6 selective reuse", () => {
  it("copies configuration with catalog identities remapped consistently and without history", () => {
    const source = validateDocument(gaming) as SpaceDocument;
    const config = copySpace(source, "Ajustes", "configuration");
    expect(config.activities).toEqual([]);
    expect(config.events).toEqual([]);
    expect(config.settings.profile).toBe(source.settings.profile);
    expect(config.catalogs.resources[0].id).not.toBe(source.catalogs.resources[0].id);
    expect(() => validateDocument(config)).not.toThrow();
    const content = copySpace(source, "Biblioteca", "withoutHistory");
    expect(content.activities.length).toBe(source.activities.length);
    expect(
      content.activities.every(
        a => !a.executions.length && !a.sessions.length && !a.historicalFacts && !a.progress
      )
    ).toBe(true);
    expect(content.planning.queue.length).toBe(source.planning.queue.length);
    expect(() => validateDocument(content)).not.toThrow();
  });
});
