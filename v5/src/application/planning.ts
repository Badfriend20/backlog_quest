import type {
  Assignment,
  QueueEntry,
  SpaceDocument,
  Context,
  PeriodGoal,
  PlanSettings,
} from "../domain/model";
import { contextsFor } from "../domain/planning";
import { canUse, contextEligibility } from "../domain/compatibility";
import { activityOf, editActive } from "./core";
import { invalid } from "./commands";
import type { Workspace } from "./workspace";

const entryOf = (s: SpaceDocument, aid: string) =>
  s.planning.queue.find(q => q.activityId === aid) ?? invalid("No está en Lista.");
export const addIntent = (w: Workspace, ids: string[], intent: QueueEntry["intent"] = "next") =>
  editActive(w, s => {
    for (const aid of new Set(ids)) {
      const a = activityOf(s, aid);
      if (a.archived) invalid("Restaura la actividad antes de planificar.");
      const current = s.planning.queue.find(q => q.activityId === aid);
      if (current) {
        current.intent = intent;
        if (intent === "next" || intent === "repeat") delete current.deferredUntil;
      } else s.planning.queue.push({ activityId: aid, intent });
    }
  });
export const updateIntent = (
  w: Workspace,
  aid: string,
  patch: Pick<QueueEntry, "intent" | "deferredUntil">
) =>
  editActive(w, s => {
    const q = entryOf(s, aid);
    q.intent = patch.intent;
    if (patch.deferredUntil) q.deferredUntil = patch.deferredUntil;
    else delete q.deferredUntil;
  });
export function removalImpact(s: SpaceDocument, ids: string[]) {
  const selected = new Set(ids);
  const first = s.planning.queue.findIndex(q => selected.has(q.activityId));
  return s.planning.queue.filter((q, i) => first >= 0 && i >= first && q.pinned).length;
}
export const removeIntents = (w: Workspace, ids: string[], confirmedPins = false) =>
  editActive(w, s => {
    if (removalImpact(s, ids) && !confirmedPins)
      invalid("Confirma la compactación de puestos fijos.");
    s.planning.queue = s.planning.queue.filter(q => !ids.includes(q.activityId));
  });
export const setPin = (w: Workspace, aid: string, pinned: boolean) =>
  editActive(w, s => {
    entryOf(s, aid).pinned = pinned;
  });
export function moveQueue(s: SpaceDocument, ids: string[], position: number) {
  const q = s.planning.queue;
  const selected = new Set(ids);
  const movable = q.filter(x => selected.has(x.activityId) && !x.pinned);
  const other = q.filter(x => !x.pinned && !selected.has(x.activityId));
  const free = q.map((x, i) => (x.pinned ? -1 : i)).filter(i => i >= 0);
  if (!movable.length) invalid("No hay entradas móviles; libera los puestos fijos.");
  if (!Number.isInteger(position) || position < 1 || position > q.length)
    invalid("Elige una posición existente.");
  const start = free.indexOf(position - 1);
  if (start < 0) invalid("Ese puesto está fijo. Elige una posición libre.");
  if (start + movable.length > free.length)
    invalid("No hay suficientes puestos libres desde esa posición.");
  const ordered = [...other.slice(0, start), ...movable, ...other.slice(start)];
  return q.map((x, i) => (x.pinned ? x : ordered[free.indexOf(i)]));
}
export type QuickMove = "up" | "down" | "middle" | "twoThirds" | "end";
// Destinations are absolute positions across the complete queue, not just filtered rows.
export function quickMovePosition(
  s: SpaceDocument,
  aid: string,
  move: QuickMove
): number | undefined {
  const queue = s.planning.queue;
  const current = queue.findIndex(q => q.activityId === aid) + 1;
  const free = queue.flatMap((q, i) => (q.pinned ? [] : [i + 1]));
  const index = free.indexOf(current);
  if (index < 0) return undefined;
  const destination =
    move === "up"
      ? free[index - 1]
      : move === "down"
        ? free[index + 1]
        : move === "end"
          ? free.at(-1)
          : (free.find(i => i >= Math.ceil(queue.length * (move === "middle" ? 1 / 2 : 2 / 3))) ??
            free.at(-1));
  return destination === current ? undefined : destination;
}
export const moveIntents = (w: Workspace, ids: string[], position: number) =>
  editActive(w, s => {
    s.planning.queue = moveQueue(s, ids, position);
  });
// Deferral changes intention and its preferred position atomically, never a run.
export const deferIntent = (w: Workspace, aid: string, until?: string) =>
  editActive(w, s => {
    const q = entryOf(s, aid);
    q.intent = until ? (q.intent === "repeat" ? "repeat" : "next") : "later";
    if (until) q.deferredUntil = until;
    else delete q.deferredUntil;
    if (!q.pinned) {
      const free = s.planning.queue.flatMap((entry, i) => (entry.pinned ? [] : [i + 1]));
      const target = free.find(i => i >= (s.settings.planning?.deferPosition ?? 2)) ?? free.at(-1);
      if (target !== undefined) s.planning.queue = moveQueue(s, [aid], target);
    }
  });
export function assignmentPreview(s: SpaceDocument, ids: string[], assignment: Assignment) {
  return [...new Set(ids)].map(aid => {
    const activity = activityOf(s, aid);
    entryOf(s, aid);
    const options = contextsFor(s, activity, assignment);
    // For automatic preference, eligibility must match requested concrete axes in the preview.
    const pref = assignment.context ?? {};
    const matching = options.filter(c =>
      (Object.keys(pref) as (keyof Context)[]).every(k => c[k] === pref[k])
    );
    const gates = (Object.keys(pref).length ? matching : options).map(c =>
      contextEligibility(s, activity, c)
    );
    const compatible =
      (assignment.mode === "auto" && !Object.keys(pref).length) || gates.some(canUse);
    return {
      activityId: aid,
      title: activity.title,
      compatible,
      reason: compatible
        ? "Compatible"
        : (gates.find(g => g.kind === "unknown")?.reason ??
          gates[0]?.reason ??
          "No hay combinación compatible."),
    };
  });
}
export const assignIntents = (
  w: Workspace,
  ids: string[],
  assignment: Assignment,
  allowBlocked = false
) =>
  editActive(w, s => {
    if (
      assignment.mode === "fixed" &&
      !Object.values(assignment.context ?? {}).some(x => typeof x === "string")
    )
      invalid("Elige al menos un acceso, recurso o entorno concreto.");
    const preview = assignmentPreview(s, ids, assignment);
    for (const row of preview)
      if (row.compatible || allowBlocked)
        entryOf(s, row.activityId).assignment = structuredClone(assignment);
    if (!preview.some(x => x.compatible || allowBlocked))
      invalid("Ninguna entrada compatible; revisa las relaciones.");
  });
export const savePlanningSettings = (w: Workspace, patch: Partial<PlanSettings>) =>
  editActive(w, s => {
    s.settings.planning = { ...s.settings.planning, ...patch };
  });
export const savePeriodGoal = (w: Workspace, goal: PeriodGoal | null, gid: string) =>
  editActive(w, s => {
    const list = (s.settings.periodGoals ?? []).filter(g => g.id !== gid);
    if (goal) list.push(goal);
    s.settings.periodGoals = list;
  });
