import { describe, expect, it } from "vitest";
import type { SpaceDocument } from "../domain/model";
import type { Workspace, WorkspaceContent } from "./workspace";
import { activeSpace, assertWorkspace } from "./workspace";
import { createActivity, newSpace } from "./commands";
import {
  archiveActivities,
  bulkPriority,
  changeRunContext,
  closeRun,
  correctRunDetails,
  createRun,
  deleteAccess,
  deletePart,
  movePart,
  removeExecution,
  deletePreset,
  duplicateActivities,
  editActivity,
  pauseRun,
  resumeRun,
  saveAccess,
  savePart,
  saveSession,
  updateRunProgress,
  saveAccessPreset,
  saveActivityPreset,
  createFromPreset,
  saveGoal,
  saveCustomField,
  saveLibraryView,
  editSettings,
} from "./core";
import { applyCatalog, previewCatalog, saveCatalog } from "./catalogs";
import {
  compatibility,
  completionCount,
  partCompletionCount,
  eligibility,
} from "../domain/compatibility";
import { libraryResults } from "../domain/library";
import gaming from "../../../docs/transformation/contract/examples/02-gaming.json";
import reading from "../../../docs/transformation/contract/examples/03-reading.json";
import mergeExample from "../../../docs/transformation/contract/examples/07-merge-before.json";
import { validateDocument } from "../domain/validate";

const ws = (d: SpaceDocument): Workspace => ({
  revision: 1,
  activeSpaceId: d.space.id,
  spaces: [structuredClone(d)],
});
const next = (w: Workspace, c: WorkspaceContent): Workspace => {
  const n = { ...c, revision: w.revision + 1 };
  assertWorkspace(n);
  return n;
};
const doc = (w: Workspace) => activeSpace(w)!;
const fixture = () => ws(validateDocument(mergeExample) as SpaceDocument);
const generic = () => {
  const w = ws(newSpace("Personal", "generic"));
  return next(w, createActivity(w, "Actividad nueva"));
};
const aid = "a-game";
const scope = { kind: "activity" } as const;
const baz = { accessId: "a-license", resourceId: "r-a-baz", environmentId: "env-baz" };
const win = { accessId: "a-license", resourceId: "r-a-win", environmentId: "env-win" };
const pastResult = { outcome: "finished", credit: "activity" } as const;

function bulkFixture() {
  const w = fixture(),
    d = doc(w);
  d.activities = Array.from({ length: 85 }, (_, i) => ({
    ...structuredClone(d.activities[0]),
    id: "activity-" + i,
    title: "Actividad " + i,
    accesses: d.activities[0].accesses.map(a => ({ ...a, id: i === 0 ? a.id : "license-" + i })),
    executions: i === 0 ? structuredClone(d.activities[0].executions) : [],
    sessions: [],
  }));
  d.planning.queue = d.activities.map(a => ({
    activityId: a.id,
    intent: "next",
    assignment: { mode: "fixed", context: { ...baz, accessId: a.accesses[0].id } },
  }));
  assertWorkspace(w);
  return w;
}
describe("B4 catalog operations", () => {
  it("merges 85 future references in one atomic write, preserving labels and facts", () => {
    const w = bulkFixture(),
      original = structuredClone(w);
    const p = previewCatalog(w, {
      key: "resources",
      source: "r-a-baz",
      target: "r-a-win",
      action: "merge",
      confirmIdentity: true,
    });
    expect(p.error).toBeUndefined();
    expect(p.counts).toEqual({ future: 85, historical: 1, open: 0, structural: 1 });
    expect(w).toEqual(original);
    const n = next(w, applyCatalog(w, p)),
      d = doc(n);
    expect(d.catalogs.resources.some(r => r.id === "r-a-baz")).toBe(false);
    expect(d.catalogs.resources.find(r => r.id === "r-a-win")!.environmentIds).toEqual([
      "env-win",
      "env-baz",
    ]);
    expect(d.planning.queue.every(q => q.assignment?.context?.resourceId === "r-a-win")).toBe(true);
    const old = doc(w).activities[0].executions[0],
      now = d.activities[0].executions[0];
    expect(now).toEqual({ ...old, context: { ...old.context, resourceId: "r-a-win" } });
    expect(() => applyCatalog(n, p)).toThrow(/Recalcula/);
    expect(previewCatalog(w, { ...p.plan, confirmIdentity: false }).error).toMatch(/misma entidad/);
  });
  it("moves only eligible future contexts to a separate device; never copies rules or changes history", () => {
    let w = bulkFixture();
    const plan = {
      key: "resources",
      source: "r-a-baz",
      target: "r-b",
      action: "transfer",
    } as const;
    let p = previewCatalog(w, plan);
    expect(p.changed).toBe(0);
    expect(p.warnings.join(" ")).toMatch(/compatibilidad/);
    const platform = structuredClone(doc(w).catalogs.platforms[0]);
    platform.compatibility!.rules!.push({
      effect: "allow",
      match: { resourceId: "r-b", environmentId: "env-baz" },
    });
    w = next(w, saveCatalog(w, "platforms", platform));
    p = previewCatalog(w, plan);
    expect(p.changed).toBe(85);
    const n = next(w, applyCatalog(w, p));
    expect(doc(n).catalogs).toEqual(doc(w).catalogs);
    expect(doc(n).activities).toEqual(doc(w).activities);
    expect(doc(n).planning.queue.every(q => q.assignment?.context?.resourceId === "r-b")).toBe(
      true
    );
  });
  it("retirement retains facts and deletion is prevented by actual open executions", () => {
    let w = fixture();
    w = next(w, createRun(w, aid, { scope, context: baz }, "active"));
    const p = previewCatalog(w, { action: "delete", key: "resources", source: "r-a-baz" });
    expect(p.error).toMatch(/ejecuciones en uso/);
    const r = previewCatalog(w, { ...p.plan, action: "retire" });
    const n = next(w, applyCatalog(w, r));
    expect(doc(n).activities).toEqual(doc(w).activities);
    expect(eligibility(doc(n), doc(n).activities[0], baz).kind).toBe("deny");
  });
  it("removes live optional references but preserves historical IDs and labels", () => {
    const w = fixture(),
      p = previewCatalog(w, { action: "delete", key: "resources", source: "r-a-baz" });
    expect(p.error).toBeUndefined();
    const n = next(w, applyCatalog(w, p));
    expect(doc(n).activities[0].executions).toEqual(doc(w).activities[0].executions);
    expect(doc(n).planning.queue[0].assignment?.context?.resourceId).toBeUndefined();
  });
});
describe("B4 core commands", () => {
  it("generic title-only creation, metadata edit and duplicating never fabricate history", () => {
    let w = generic();
    const a = doc(w).activities[0];
    expect(a.parts).toEqual([]);
    expect(a.accesses).toEqual([]);
    w = next(w, createRun(w, a.id, { scope, context: {} }, "closed", { result: pastResult }));
    const old = doc(w).activities[0].executions[0];
    w = next(w, editActivity(w, a.id, { title: "Otra", priority: "high", notes: "Ejemplo" }));
    expect(doc(w).activities[0].executions[0]).toEqual(old);
    w = next(w, duplicateActivities(w, [a.id]));
    expect(doc(w).activities[1].executions).toEqual([]);
    expect(completionCount(doc(w).activities[1])).toBe(0);
    expect(doc(w).activities[1].id).not.toBe(a.id);
    w = next(w, archiveActivities(w, [a.id], true));
    expect(libraryResults(doc(w), {})).toHaveLength(1);
    w = next(w, bulkPriority(w, [a.id], "low"));
    expect(doc(w).activities[0].priority).toBe("low");
  });
  it("contextual additions are atomic and invalid relations never mutate the input", () => {
    const w = generic(),
      a = doc(w).activities[0],
      previous = structuredClone(w);
    expect(() =>
      saveAccess(
        w,
        a.id,
        { id: "acc", availability: "available", platformId: "missing" },
        { environments: [{ id: "env", name: "OS" }] }
      )
    ).toThrow();
    expect(w).toEqual(previous);
    const n = next(
      w,
      saveAccess(
        w,
        a.id,
        { id: "acc", availability: "available", platformId: "p" },
        { platforms: [{ id: "p", name: "Tienda" }] }
      )
    );
    expect(doc(n).catalogs.platforms[0].id).toBe("p");
    expect(doc(n).activities[0].accesses[0].platformId).toBe("p");
    expect(compatibility(doc(n), doc(n).activities[0], {}).kind).toBe("notApplicable");
    expect(eligibility(doc(n), doc(n).activities[0], {}).kind).toBe("unknown");
  });
  it("tracks actual context changes, not corrections, and keeps the execution ID", () => {
    let w = fixture();
    w = next(w, createRun(w, aid, { scope, context: baz }, "active"));
    const x = doc(w).activities[0].executions.at(-1)!;
    w = next(w, pauseRun(w, aid, x.id));
    w = next(w, resumeRun(w, aid, x.id));
    w = next(w, saveCatalog(w, "platforms", { ...doc(w).catalogs.platforms[0], name: "Renamed" }));
    w = next(w, changeRunContext(w, aid, x.id, win, "correct", false));
    let current = doc(w).activities[0].executions.at(-1)!;
    expect(current.previousContexts).toEqual([]);
    expect(current.snapshot?.platformName).toBe("Biblioteca PC");
    expect(current.context).toEqual(win);
    expect(() => changeRunContext(w, aid, x.id, baz, "change", false)).toThrow(/Confirma/);
    w = next(w, changeRunContext(w, aid, x.id, baz, "change", true));
    current = doc(w).activities[0].executions.at(-1)!;
    expect(current.id).toBe(x.id);
    expect(current.previousContexts[0].context).toEqual(win);
    w = next(w, closeRun(w, aid, x.id, pastResult));
    expect(completionCount(doc(w).activities[0])).toBe(2);
    expect(doc(w).activities[0].executions.at(-1)?.closedOn).toBeUndefined();
  });
  it("plans do not claim usage; an open part and access cannot be deleted", () => {
    let w = fixture();
    w = next(w, savePart(w, aid, { id: "part", title: "DLC" }));
    w = next(
      w,
      createRun(w, aid, { scope: { kind: "part", partId: "part" }, context: win }, "planned")
    );
    const x = doc(w).activities[0].executions.at(-1)!;
    expect(x.snapshot).toBeUndefined();
    expect(x.startedOn).toBeUndefined();
    w = next(w, resumeRun(w, aid, x.id));
    expect(() => deletePart(w, aid, "part")).toThrow(/abiertas/);
    expect(() => deleteAccess(w, aid, "a-license")).toThrow(/en uso/);
    w = next(w, updateRunProgress(w, aid, x.id, undefined, "Parte en progreso"));
    expect(doc(w).activities[0].executions.at(-1)?.notes).toBe("Parte en progreso");
  });
  it("unknown dates and session duration remain unknown, correction preserves unchanged labels", () => {
    let w = fixture();
    w = next(w, createRun(w, aid, { scope, context: {} }, "closed", { result: pastResult }));
    const x = doc(w).activities[0].executions.at(-1)!;
    expect(x.startedOn).toBeUndefined();
    expect(x.closedOn).toBeUndefined();
    w = next(w, saveSession(w, aid, { id: "session", context: baz, notes: "Sin fecha" }));
    const session = doc(w).activities[0].sessions[0];
    expect(session.minutes).toBeUndefined();
    w = next(
      w,
      saveCatalog(w, "resources", { ...doc(w).catalogs.resources[1], name: "Equipo renombrado" })
    );
    w = next(w, saveSession(w, aid, { ...session, notes: "Corregida" }));
    expect(doc(w).activities[0].sessions[0].snapshot).toEqual(session.snapshot);
  });
});

describe("B4 specification and saved filters", () => {
  const d = validateDocument(gaming) as SpaceDocument;
  it.each([
    ["a-steam", "r-a", "env-win", "allow"],
    ["a-steam", "r-a", "env-baz", "deny"],
    ["a-steam", "r-b", "env-baz", "allow"],
    ["a-app", "r-b", "env-baz", "deny"],
    ["a-app", "r-b", "env-win", "allow"],
    ["a-steam", "r-console", "env-win", "deny"],
    ["a-steam", "r-unknown", "env-win", "unknown"],
  ])("matches specification for %s %s %s", (accessId, resourceId, environmentId, expected) => {
    expect(compatibility(d, d.activities[0], { accessId, resourceId, environmentId }).kind).toBe(
      expected
    );
  });
  it("read without a physical device, preserve explicit no-apply axes", () => {
    const r = validateDocument(reading) as SpaceDocument;
    expect(
      compatibility(r, r.activities[0], {
        accessId: "a-paper",
        resourceId: null,
        environmentId: null,
      }).kind
    ).toBe("allow");
  });
  it("honors saved date, intention, eligibility, privacy and manual order", () => {
    const w = bulkFixture(),
      data = doc(w);
    expect(libraryResults(data, { intent: "next" })).toHaveLength(85);
    expect(libraryResults(data, { intent: "repeat" })).toHaveLength(0);
    expect(libraryResults(data, { dateFrom: "2026-11-01", dateTo: "2026-11-03" })).toHaveLength(1);
    expect(libraryResults(data, { eligibility: "ready" })).toHaveLength(85);
    data.activities[0].private = true;
    expect(libraryResults(data, { dateFrom: "2026-11-01" })).toHaveLength(0);
    expect(libraryResults(data, { dateFrom: "2026-11-01", includePrivate: true })).toHaveLength(1);
    data.planning.queue.reverse();
    expect(libraryResults(data, {}, "manual")[0].id).toBe("activity-84");
  });
});

describe("B4 optional extensions", () => {
  it("reuses access and activity presets with new identities and no facts", () => {
    let w = fixture();
    w = next(
      w,
      saveAccessPreset(w, {
        id: "access-preset",
        name: "Licencia",
        access: {
          label: "Nueva licencia",
          platformId: doc(w).catalogs.platforms[0].id,
          availability: "available",
        },
      })
    );
    w = next(
      w,
      saveActivityPreset(w, {
        id: "activity-preset",
        name: "Partes",
        priority: "high",
        parts: [{ title: "Campaña" }],
        accessPresetIds: ["access-preset"],
      })
    );
    w = next(w, createFromPreset(w, "Nueva", "activity-preset"));
    w = next(w, createFromPreset(w, "Otra", "activity-preset"));
    const [a, b] = doc(w).activities.slice(-2);
    expect(a.priority).toBe("high");
    expect(a.parts[0].title).toBe("Campaña");
    expect(a.parts[0].id).not.toEqual(b.parts[0].id);
    expect(a.accesses[0].id).not.toEqual(b.accesses[0].id);
    expect(a.executions).toEqual([]);
    expect(a.sessions).toEqual([]);
  });
  it("persists typed fields, checklist and saved views through exportable validation, without fabricating metrics", () => {
    let w = generic();
    const id = doc(w).activities[0].id;
    w = next(w, saveGoal(w, id, { id: "goal", title: "Un paso", done: true }, "goal"));
    w = next(
      w,
      saveCustomField(w, id, { id: "field", label: "Páginas", type: "number", value: 12 }, "field")
    );
    w = next(
      w,
      saveLibraryView(w, {
        id: "view",
        name: "Prioridad",
        area: "library",
        filters: { priority: "normal" },
        sort: "title",
      })
    );
    w = next(w, editSettings(w, { vocabulary: { activity: "Libro" } }));
    const roundtrip = validateDocument(JSON.parse(JSON.stringify(doc(w)))) as SpaceDocument;
    expect(roundtrip.activities[0].goals?.[0].done).toBe(true);
    expect(roundtrip.activities[0].customFields?.[0].value).toBe(12);
    expect(roundtrip.settings.savedViews?.[0].filters.priority).toBe("normal");
    expect(completionCount(roundtrip.activities[0])).toBe(0);
  });
});

describe("B6.01 recovered core actions", () => {
  it("creates run context and catalogs atomically; invalid relation leaves the original intact", () => {
    const w = generic(),
      a = doc(w).activities[0],
      original = structuredClone(w);
    const additions = {
      catalogs: {
        resources: [
          { id: "r", name: "Equipo", priority: "normal" as const, environmentIds: ["e"] },
        ],
        environments: [{ id: "e", name: "Sistema" }],
        platforms: [{ id: "p", name: "Tienda", compatibility: { default: "allow" as const } }],
      },
      accesses: [{ id: "acc", platformId: "p", availability: "available" as const }],
    };
    const context = { accessId: "acc", resourceId: "r", environmentId: "e" };
    expect(() =>
      createRun(
        w,
        a.id,
        { scope, context: { ...context, resourceId: "missing" } },
        "active",
        undefined,
        additions
      )
    ).toThrow();
    expect(w).toEqual(original);
    const n = next(w, createRun(w, a.id, { scope, context }, "active", undefined, additions));
    expect(doc(n).activities[0].accesses[0].id).toBe("acc");
    expect(doc(n).catalogs.resources[0].id).toBe("r");
    expect(doc(n).activities[0].executions[0].snapshot?.resourceName).toBe("Equipo");
    expect(doc(n).events.some(e => e.kind === "execution-created")).toBe(true);
  });
  it("retains aggregate part facts and preserves independent sessions on explicit run removal", () => {
    let w = generic();
    const a = doc(w).activities[0];
    w = next(
      w,
      savePart(w, a.id, {
        id: "p1",
        title: "Primera",
        historicalFacts: { untrackedCompletions: 2 },
      })
    );
    w = next(w, savePart(w, a.id, { id: "p2", title: "Segunda" }));
    expect(() => deletePart(w, a.id, "p1")).toThrow(/históricos/);
    w = next(w, movePart(w, a.id, "p2", -1));
    expect(doc(w).activities[0].parts.map(x => x.id)).toEqual(["p2", "p1"]);
    w = next(w, createRun(w, a.id, { scope, context: {} }, "closed", { result: pastResult }));
    const rid = doc(w).activities[0].executions[0].id;
    w = next(w, saveSession(w, a.id, { id: "s", executionId: rid, minutes: 20 }));
    expect(() => removeExecution(w, a.id, rid, false)).toThrow(/confirmación/);
    w = next(w, removeExecution(w, a.id, rid, true));
    expect(doc(w).activities[0].executions).toEqual([]);
    expect(doc(w).activities[0].sessions).toEqual([{ id: "s", minutes: 20 }]);
    expect(doc(w).events.some(e => e.executionId === rid)).toBe(false);
  });
  it("corrects the scope and known start of the same execution without fabricating a new use", () => {
    let w = generic();
    const a = doc(w).activities[0];
    w = next(w, savePart(w, a.id, { id: "p", title: "Parte" }));
    w = next(
      w,
      createRun(w, a.id, { scope, context: {}, startedOn: "2026-10-01" }, "closed", {
        result: pastResult,
        closedOn: "2026-10-02",
      })
    );
    const rid = doc(w).activities[0].executions[0].id;
    const v = {
      scope: { kind: "part" as const, partId: "p" },
      startedOn: "2026-09-30",
      result: { outcome: "finished" as const, credit: "part" as const },
      label: "Corregido",
      confirmed: false,
    };
    expect(() => correctRunDetails(w, a.id, rid, v)).toThrow(/Confirma/);
    w = next(w, correctRunDetails(w, a.id, rid, { ...v, confirmed: true }));
    const r = doc(w).activities[0].executions[0];
    expect(r).toMatchObject({
      id: rid,
      label: "Corregido",
      startedOn: "2026-09-30",
      snapshot: { partTitle: "Parte" },
      result: v.result,
    });
    expect(r.previousContexts).toEqual([]);
    expect(doc(w).activities[0].sessions).toEqual([]);
  });
  it("does not expose private relation labels in catalog impact previews", () => {
    const w = fixture();
    doc(w).activities[0].private = true;
    doc(w).settings.hidePrivateByDefault = true;
    const p = previewCatalog(w, { key: "resources", source: "r-a-baz", action: "retire" });
    expect(JSON.stringify(p)).not.toContain(doc(w).activities[0].title);
    expect(JSON.stringify(p)).toContain("Actividad privada");
  });
  it("prevents deletion of access presets linked to activity presets", () => {
    let w = generic();
    w = next(
      w,
      saveAccessPreset(w, { id: "acc", name: "Licencia", access: { availability: "unknown" } })
    );
    w = next(
      w,
      saveActivityPreset(w, { id: "activity-preset", name: "Plantilla", accessPresetIds: ["acc"] })
    );
    expect(() => deletePreset(w, "accesses", "acc")).toThrow(/vinculada/);
    w = next(w, deletePreset(w, "activities", "activity-preset"));
    w = next(w, deletePreset(w, "accesses", "acc"));
    expect(doc(w).settings.presets?.accesses).toEqual([]);
  });
});

describe("previous executions and existing completion credits", () => {
  const previous = { kind: "part", partId: "campaign" } as const;
  const pastFixture = (activityCount = 1, partCount = 0) => {
    const w = generic();
    const a = doc(w).activities[0];
    a.historicalFacts = {
      untrackedCompletions: activityCount,
      lastUseOn: "2026-09-02",
      notes: "Known past use",
    };
    a.parts = [
      {
        id: "campaign",
        title: "Campaña",
        ...(partCount ? { historicalFacts: { untrackedCompletions: partCount } } : {}),
      },
      { id: "extra", title: "Expansión" },
    ];
    return next(w, createRun(w, a.id, { scope: previous, context: {} }, "active"));
  };
  it("adds the missing replay without double-counting the whole-game completion, inventing dates or changing the active execution", () => {
    const w = pastFixture();
    const a = doc(w).activities[0];
    const original = structuredClone(w);
    const n = next(
      w,
      createRun(w, a.id, { scope: previous, context: {}, label: "Primera vuelta" }, "closed", {
        result: pastResult,
        historicalCredit: "activity",
      })
    );
    const updated = doc(n).activities[0];
    expect(w).toEqual(original);
    expect(updated.executions[0]).toEqual(a.executions[0]);
    expect(updated.executions[1]).toMatchObject({
      state: "closed",
      scope: previous,
      result: pastResult,
      snapshot: { partTitle: "Campaña" },
    });
    expect(updated.executions[1].startedOn).toBeUndefined();
    expect(updated.executions[1].closedOn).toBeUndefined();
    expect(updated.historicalFacts).toEqual({ lastUseOn: "2026-09-02", notes: "Known past use" });
    expect(completionCount(updated)).toBe(completionCount(a));
    expect(partCompletionCount(updated, "campaign")).toBe(1);
    expect(doc(n).planning).toEqual(doc(w).planning);
    expect(updated.sessions).toEqual(a.sessions);
    expect(() =>
      createRun(n, a.id, { scope: previous, context: {} }, "closed", {
        result: pastResult,
        historicalCredit: "activity",
      })
    ).toThrow(/ya no está disponible/);
  });
  it("uses part-only or both credits explicitly, preserving the appropriate counters", () => {
    const w = pastFixture(2, 1);
    const a = doc(w).activities[0];
    const part = next(
      w,
      createRun(w, a.id, { scope: previous, context: {} }, "closed", {
        result: { outcome: "finished", credit: "part" },
        historicalCredit: "part",
      })
    );
    const p = doc(part).activities[0];
    expect(p.historicalFacts).toEqual(a.historicalFacts);
    expect(p.parts[0].historicalFacts).toBeUndefined();
    expect(completionCount(p)).toBe(completionCount(a));
    expect(partCompletionCount(p, "campaign")).toBe(partCompletionCount(a, "campaign"));
    const both = next(
      w,
      createRun(w, a.id, { scope: previous, context: {} }, "closed", {
        result: pastResult,
        historicalCredit: "both",
      })
    );
    const b = doc(both).activities[0];
    expect(b.historicalFacts?.untrackedCompletions).toBe(1);
    expect(b.parts[0].historicalFacts).toBeUndefined();
    expect(completionCount(b)).toBe(completionCount(a));
    expect(partCompletionCount(b, "campaign")).toBe(partCompletionCount(a, "campaign"));
  });
  it("treats a new past execution as additional and rejects inconsistent or stale credit selections atomically", () => {
    const w = pastFixture(1, 0);
    const a = doc(w).activities[0];
    const original = structuredClone(w);
    expect(() =>
      createRun(w, a.id, { scope: previous, context: {} }, "closed", {
        result: { outcome: "finished", credit: "part" },
        historicalCredit: "activity",
      })
    ).toThrow(/corresponder/);
    expect(() =>
      createRun(w, a.id, { scope: previous, context: {} }, "closed", {
        result: pastResult,
        historicalCredit: "both",
      })
    ).toThrow(/disponible/);
    expect(() =>
      createRun(w, a.id, { scope, context: {} }, "closed", {
        result: { outcome: "finished", credit: "part" },
        historicalCredit: "part",
      })
    ).toThrow(/disponible/);
    expect(() =>
      createRun(w, a.id, { scope: previous, context: {} }, "closed", {
        result: { outcome: "abandoned", credit: "none" },
        historicalCredit: "activity",
      })
    ).toThrow(/corresponder/);
    expect(() =>
      createRun(w, a.id, { scope: previous, context: {} }, "planned", {
        result: pastResult,
        historicalCredit: "activity",
      })
    ).toThrow(/anterior/);
    expect(() =>
      createRun(w, a.id, { scope: previous, context: {}, startedOn: "2026-10-02" }, "closed", {
        result: pastResult,
        historicalCredit: "activity",
        closedOn: "2026-10-01",
      })
    ).toThrow();
    expect(w).toEqual(original);
    const n = next(
      w,
      createRun(w, a.id, { scope: previous, context: {} }, "closed", { result: pastResult })
    );
    const updated = doc(n).activities[0];
    expect(updated.historicalFacts).toEqual(a.historicalFacts);
    expect(completionCount(updated)).toBe(completionCount(a) + 1);
  });
});
