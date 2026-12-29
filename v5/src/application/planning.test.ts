import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Activity, Agenda, SpaceDocument } from "../domain/model";
import { activeSpace, assertWorkspace } from "./workspace";
import type { Workspace, WorkspaceContent } from "./workspace";
import { newSpace } from "./commands";
import {
  addIntent,
  deferIntent,
  assignIntents,
  assignmentPreview,
  moveIntents,
  quickMovePosition,
  removalImpact,
  removeIntents,
  setPin,
  updateIntent,
  savePeriodGoal,
} from "./planning";
import { closeRun, createRun, resumeRun, pauseRun, bulkPriority } from "./core";
import { physicalUse, recommendations, reviewQueue, contextsFor } from "../domain/planning";
import {
  agendaConflicts,
  beginningOfWeek,
  calendar,
  collides,
  periodValue,
} from "../domain/agenda";
import { saveAgenda, saveAgendaPreset, saveSlotProfile } from "./agenda";
const day = "2026-12-28";
// Test commands generate local dates; keep them on the same calendar day as fixtures.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 28, 12));
});
afterEach(() => vi.useRealTimers());
const a = (i: number): Activity => ({
  id: "a" + i,
  title: "Título " + i,
  priority: "normal",
  availability: "unrestricted",
  parts: [],
  accesses: [{ id: "license" + i, platformId: "store", availability: "available" }],
  executions: [],
  sessions: [],
});
function fixture(n = 5): Workspace {
  const s = newSpace("Rotación sintética", "gaming");
  s.settings.capabilities.push("agenda", "goals");
  s.catalogs = {
    resources: [
      { id: "handheld", name: "Equipo A", priority: "normal", environmentIds: ["win", "baz"] },
      { id: "console", name: "Equipo B", priority: "normal", environmentIds: ["win"] },
    ],
    environments: [
      { id: "win", name: "Windows" },
      { id: "baz", name: "Bazzite" },
    ],
    platforms: [{ id: "store", name: "Tienda", compatibility: { default: "allow" } }],
    accessMethods: [],
    slots: [
      { id: "am", name: "Mañana", startsAt: "09:00", endsAt: "10:00" },
      { id: "pm", name: "Tarde", startsAt: "19:00", endsAt: "20:00" },
    ],
  };
  s.activities = Array.from({ length: n }, (_, i) => a(i));
  s.planning.queue = s.activities.map(a => ({ activityId: a.id, intent: "next" }));
  const w = { revision: 1, activeSpaceId: s.space.id, spaces: [s] };
  assertWorkspace(w);
  return w;
}
const doc = (w: Workspace) => activeSpace(w)!;
const next = (w: Workspace, c: WorkspaceContent) => {
  const x = { ...c, revision: w.revision + 1 };
  assertWorkspace(x);
  return x;
};
const ids = (w: Workspace) => doc(w).planning.queue.map(x => x.activityId);
const plan = (w: Workspace, i: number) =>
  next(
    w,
    createRun(
      w,
      "a" + i,
      {
        scope: { kind: "activity" },
        context: { accessId: "license" + i, resourceId: "handheld", environmentId: "win" },
      },
      "planned"
    )
  );
const recurrence = (slotId = "am"): Agenda => ({
  recurrences: [{ weekday: 1, slotId }],
  exceptions: [],
});
const runId = (s: SpaceDocument, i: number) => s.activities[i].executions[0].id;

describe("Manual queue, fixed positions, bulk assignment", () => {
  it("adds once, updates intention without touching history or priority", () => {
    let w = fixture();
    w = next(w, addIntent(w, ["a0", "a0"], "repeat"));
    expect(ids(w)).toHaveLength(5);
    expect(doc(w).planning.queue[0].intent).toBe("repeat");
    expect(doc(w).activities[0].executions).toHaveLength(0);
  });
  it("moves to exact free positions and respects pins, even in batch", () => {
    let w = fixture(8);
    w = next(w, setPin(w, "a2", true));
    w = next(w, setPin(w, "a5", true));
    expect(() => moveIntents(w, ["a0"], 3)).toThrow(/fijo/);
    w = next(w, moveIntents(w, ["a0", "a5", "a1"], 5));
    expect(ids(w)).toEqual(["a3", "a4", "a2", "a6", "a0", "a5", "a1", "a7"]);
    expect(doc(w).planning.queue[2].pinned).toBe(true);
    expect(doc(w).planning.queue[5].pinned).toBe(true);
    expect(() => moveIntents(w, ["a0", "a1"], 8)).toThrow(/suficientes/);
  });
  it("uses the entire queue and skips fixed positions for quick moves", () => {
    let w = fixture(8);
    w = next(w, setPin(w, "a2", true));
    w = next(w, setPin(w, "a5", true));
    w = next(w, setPin(w, "a7", true));
    const s = doc(w);
    expect(quickMovePosition(s, "a1", "down")).toBe(4);
    expect(quickMovePosition(s, "a3", "up")).toBe(2);
    expect(quickMovePosition(s, "a0", "up")).toBeUndefined();
    expect(quickMovePosition(s, "a2", "end")).toBeUndefined();
    expect(quickMovePosition(s, "a0", "middle")).toBe(4);
    expect(quickMovePosition(s, "a0", "twoThirds")).toBe(7);
    expect(quickMovePosition(s, "a0", "end")).toBe(7);
    w = next(w, moveIntents(w, ["a0"], quickMovePosition(s, "a0", "end")!));
    expect(ids(w)).toEqual(["a1", "a3", "a2", "a4", "a6", "a5", "a0", "a7"]);
    expect(s.planning.queue[0].activityId).toBe("a0");
    expect(quickMovePosition(doc(w), "a0", "end")).toBeUndefined();
  });
  it("removes only intention and confirms compaction", () => {
    let w = fixture();
    w = next(w, setPin(w, "a3", true));
    expect(removalImpact(doc(w), ["a1"])).toBe(1);
    expect(() => removeIntents(w, ["a1"])).toThrow(/compactación/);
    w = next(w, removeIntents(w, ["a1"], true));
    expect(ids(w)).not.toContain("a1");
    expect(doc(w).activities).toHaveLength(5);
  });
  it("bulk assignment of 85 across compatibility; skips denied and preserves priorities", () => {
    let w = fixture(85);
    const s = doc(w);
    s.activities[3].accesses[0].compatibility = { default: "deny" };
    const assignment = {
      mode: "fixed",
      context: { resourceId: "handheld", environmentId: "baz" },
    } as const;
    const preview = assignmentPreview(s, ids(w), assignment);
    expect(preview.filter(r => r.compatible)).toHaveLength(84);
    w = next(w, assignIntents(w, ids(w), assignment));
    expect(doc(w).planning.queue.filter(q => q.assignment)).toHaveLength(84);
    expect(doc(w).activities.every(a => a.priority === "normal")).toBe(true);
    w = next(w, bulkPriority(w, ["a0", "a1"], "high"));
    expect(doc(w).planning.queue[0].assignment).toEqual(assignment);
  });
  it("stores explicitly blocked fixed preferences but never substitutes them", () => {
    let w = fixture();
    doc(w).activities[0].accesses[0].compatibility = { default: "deny" };
    w = next(
      w,
      assignIntents(w, ["a0"], { mode: "fixed", context: { resourceId: "handheld" } }, true)
    );
    expect(doc(w).planning.queue[0].assignment?.mode).toBe("fixed");
    expect(reviewQueue(doc(w), day)[0].candidates).toHaveLength(0);
  });
  it("rejects fixed preference without concrete identity", () => {
    const w = fixture();
    expect(() =>
      assignIntents(w, ["a0"], { mode: "fixed", context: { resourceId: null } }, true)
    ).toThrow(/concreto/);
  });
  it("defers atomically at the configured free position and honors pins", () => {
    let w = fixture();
    doc(w).settings.planning = { deferPosition: 3 };
    w = next(w, setPin(w, "a2", true));
    w = next(w, deferIntent(w, "a0", "2026-12-30"));
    expect(ids(w)).toEqual(["a1", "a3", "a2", "a0", "a4"]);
    expect(doc(w).planning.queue[3].deferredUntil).toBe("2026-12-30");
    w = next(w, deferIntent(w, "a2"));
    expect(ids(w)[2]).toBe("a2");
    expect(doc(w).planning.queue[2].intent).toBe("later");
    expect(doc(w).activities).toEqual(fixture().spaces[0].activities);
  });
  it("aligns the calendar to the configured Monday or Sunday including year boundaries", () => {
    expect(beginningOfWeek("2027-01-01", 1)).toBe("2026-12-28");
    expect(beginningOfWeek("2027-01-01", 7)).toBe("2026-12-27");
    expect(beginningOfWeek("2027-01-03", 7)).toBe("2027-01-03");
  });
  it("defers without touching runs, restores intention after date", () => {
    let w = fixture();
    w = next(w, updateIntent(w, "a0", { intent: "repeat", deferredUntil: "2026-12-30" }));
    expect(reviewQueue(doc(w), day)[0].reason).toMatch(/Aplazado/);
    expect(reviewQueue(doc(w), "2026-12-30")[0].candidates.length).toBeGreaterThan(0);
  });
  it("closing whole execution can move intent to repeat but closing part cannot", () => {
    let w = fixture();
    w = plan(w, 0);
    const r = runId(doc(w), 0);
    w = next(w, resumeRun(w, "a0", r));
    w = next(w, closeRun(w, "a0", r, { outcome: "finished", credit: "activity" }, day, "repeat"));
    expect(doc(w).planning.queue[0].intent).toBe("repeat");
    expect(doc(w).activities[0].executions[0].id).toBe(r);
    const s = doc(w);
    s.activities[1].parts.push({ id: "p1", title: "Parte" });
    w = next(
      w,
      createRun(
        w,
        "a1",
        {
          scope: { kind: "part", partId: "p1" },
          context: { accessId: "license1", resourceId: "handheld", environmentId: "win" },
        },
        "active"
      )
    );
    w = next(
      w,
      closeRun(
        w,
        "a1",
        runId(doc(w), 1),
        { outcome: "finished", credit: "part" },
        day,
        "remove",
        true
      )
    );
    expect(ids(w)).toContain("a1");
  });
});
describe("Ranking is pure, physical and explainable", () => {
  it("combines OS under one resource and excludes planned facts", () => {
    let w = fixture();
    w = plan(w, 0);
    const s = doc(w);
    s.activities[1].sessions = [
      {
        id: "session1",
        on: "2026-12-01",
        minutes: 20,
        context: { resourceId: "handheld", environmentId: "baz" },
        snapshot: { activityTitle: "Título 1" },
      },
    ];
    s.activities[2].sessions = [
      {
        id: "session2",
        on: "2026-12-27",
        minutes: 5,
        context: { resourceId: "handheld", environmentId: "win" },
        snapshot: { activityTitle: "Título 2" },
      },
    ];
    expect(physicalUse(s, day).get("handheld")).toEqual({ last: "2026-12-27", active: 0 });
    expect(physicalUse(s, day).get("console")?.last).toBeUndefined();
    const before = structuredClone(s),
      out = recommendations(s, day);
    expect(out[0].context.resourceId).toBe("console");
    expect(out.map(x => x.context.resourceId)).toContain("handheld");
    expect(out.every(x => x.activity.id !== "a0")).toBe(true);
    expect(s).toEqual(before);
  });
  it("lower physical priority reduces score but stays eligible", () => {
    const s = doc(fixture());
    s.settings.planning = { weights: { resourceRecency: 0, diversity: 0 } };
    s.catalogs.resources[0].priority = "low";
    s.catalogs.resources[1].priority = "high";
    const row = reviewQueue(s, day)[0];
    expect(row.candidates.some(x => x.context.resourceId === "handheld")).toBe(true);
    expect(recommendations(s, day)[0].context.resourceId).toBe("console");
  });
  it("gates future, dependency, wishlist, privacy, retired, unknown access and open runs", () => {
    const s = doc(fixture(8));
    s.activities[0].availableFrom = "2027-01-01";
    s.activities[1].dependencyIds = ["a0"];
    s.activities[2].private = true;
    s.planning.queue[3].intent = "wishlist";
    s.activities[4].accesses[0].availability = "unknown";
    s.planning.queue[5].assignment = { mode: "fixed", context: { resourceId: "handheld" } };
    s.catalogs.resources[0].retired = true;
    s.activities[6].archived = true;
    expect(recommendations(s, day).map(x => x.activity.id)).toEqual(["a7"]);
  });
  it("reading uses an explicit no-device context without inventing a resource", () => {
    const s = doc(fixture());
    s.settings.capabilities = ["planning"];
    s.activities[0].accesses = [];
    expect(contextsFor(s, s.activities[0])).toEqual([
      { accessId: null, resourceId: null, environmentId: null },
    ]);
    expect(reviewQueue(s, day)[0].candidates).toHaveLength(1);
  });
  it("fixed axis restricts and automatic axis does not restrict alternatives", () => {
    const s = doc(fixture());
    expect(
      contextsFor(s, s.activities[0], { mode: "fixed", context: { resourceId: "console" } }).every(
        c => c.resourceId === "console"
      )
    ).toBe(true);
    expect(
      contextsFor(s, s.activities[0], { mode: "auto", context: { resourceId: "console" } }).some(
        c => c.resourceId === "handheld"
      )
    ).toBe(true);
  });
  it("handles thousand synthetic activities without persisting scores", () => {
    const s = doc(fixture(1000));
    expect(recommendations(s, day)).toHaveLength(5);
    expect(s.planning.queue.every(q => Object.keys(q).length === 2)).toBe(true);
  });
});
describe("Optional agenda and factual goals", () => {
  it("same day different slots do not collide, same slot does", () => {
    expect(collides(recurrence(), recurrence("pm"), day)).toBe(false);
    expect(collides(recurrence(), recurrence(), day)).toBe(true);
  });
  it("adds/skips exceptions precisely including one-off conflicts", () => {
    const r = recurrence(),
      skip = { ...r, exceptions: [{ on: day, slotId: "am", action: "skip" as const }] };
    const add = {
      recurrences: [],
      exceptions: [{ on: day, slotId: "am", action: "add" as const }],
    };
    expect(collides(r, add, day)).toBe(true);
    expect(collides(skip, add, day)).toBe(false);
  });
  it("conflict is atomic and explicit replace removes only another agenda", () => {
    let w = fixture();
    w = plan(w, 0);
    w = plan(w, 1);
    const r0 = runId(doc(w), 0),
      r1 = runId(doc(w), 1);
    w = next(w, saveAgenda(w, "a0", r0, recurrence()));
    expect(agendaConflicts(doc(w), r1, recurrence())).toHaveLength(1);
    expect(() => saveAgenda(w, "a1", r1, recurrence())).toThrow(/conflictos/);
    expect(doc(w).activities[0].executions[0].agenda).toBeDefined();
    w = next(w, saveAgenda(w, "a1", r1, recurrence(), [r0]));
    expect(doc(w).activities[0].executions[0].agenda).toBeUndefined();
    expect(doc(w).activities[0].executions[0].state).toBe("planned");
    expect(calendar(doc(w), day, 1)[0].items[0].activity.id).toBe("a1");
  });
  it("paused agenda sleeps and validates again on resume", () => {
    let w = fixture();
    w = plan(w, 0);
    w = plan(w, 1);
    const r0 = runId(doc(w), 0),
      r1 = runId(doc(w), 1);
    w = next(w, saveAgenda(w, "a0", r0, recurrence()));
    w = next(w, resumeRun(w, "a0", r0));
    w = next(w, pauseRun(w, "a0", r0));
    w = next(w, saveAgenda(w, "a1", r1, recurrence()));
    expect(() => resumeRun(w, "a0", r0)).toThrow(/agenda coincide/);
  });
  it("calendar excludes private, paused and closed and remains read-only", () => {
    let w = fixture();
    w = plan(w, 0);
    w = plan(w, 1);
    const r0 = runId(doc(w), 0),
      r1 = runId(doc(w), 1);
    w = next(w, saveAgenda(w, "a0", r0, recurrence()));
    w = next(w, saveAgenda(w, "a1", r1, recurrence("pm")));
    doc(w).activities[0].private = true;
    const before = structuredClone(doc(w));
    expect(calendar(doc(w), day, 1)[0].items).toHaveLength(1);
    expect(calendar(doc(w), day, 1, true)[0].items).toHaveLength(2);
    expect(doc(w)).toEqual(before);
  });
  it("slot profiles and templates independent from execution", () => {
    let w = fixture();
    w = next(w, saveSlotProfile(w, { id: "profile-one", name: "Turnos", slotIds: ["am", "pm"] }));
    w = next(w, saveAgendaPreset(w, { id: "preset-one", name: "Semanal", agenda: recurrence() }));
    expect(doc(w).settings.planning?.preferredSlotProfileId).toBe("profile-one");
    expect(doc(w).activities.every(a => !a.executions.length)).toBe(true);
  });
  it("period goals count dated facts, never planned estimate or unknown minutes", () => {
    let w = fixture();
    const s = doc(w);
    s.activities[0].sessions = [
      { id: "session-fact", on: day, minutes: 25 },
      { id: "session-nodate", minutes: 60 },
      { id: "session-unknown", on: day },
    ];
    w = plan(w, 1);
    w = next(
      w,
      saveAgenda(w, "a1", runId(doc(w), 1), {
        ...recurrence(),
        estimate: { minMinutes: 30, maxMinutes: 60 },
      })
    );
    const goal = { id: "goal-month", period: "2026-12", metric: "minutes", target: 100 } as const;
    w = next(w, savePeriodGoal(w, goal, goal.id));
    expect(periodValue(doc(w), goal)).toBe(25);
    expect(periodValue(doc(w), { ...goal, metric: "sessions" })).toBe(2);
    expect(periodValue(doc(w), { ...goal, metric: "completed" })).toBe(0);
  });
});
