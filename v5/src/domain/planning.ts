import type { Activity, Assignment, Context, Priority, QueueEntry, SpaceDocument } from "./model";
import { canUse, eligibility, localDay } from "./compatibility";

export const priorityValue: Record<Priority, number> = {
  critical: 1,
  high: 0.75,
  normal: 0.5,
  low: 0.15,
};
export const defaultWeights = {
  activityPriority: 2,
  manualOrder: 0.8,
  resourceRecency: 1.6,
  resourcePriority: 1.4,
  resourceBusy: 0.7,
  diversity: 0.8,
};
export type WeightKey = keyof typeof defaultWeights;
const axes = ["accessId", "resourceId", "environmentId"] as const;
const matches = (c: Context, restriction: Context) =>
  axes.every(k => !Object.hasOwn(restriction, k) || c[k] === restriction[k]);
const key = (c: Context) => axes.map(k => c[k] ?? "").join("|");
export function contextsFor(s: SpaceDocument, a: Activity, assignment?: Assignment) {
  const restriction = assignment?.context ?? {};
  const fixed = assignment?.mode === "fixed";
  const accessIds = a.accesses.filter(x => !x.retired).map(x => x.id);
  const accesses: (string | null)[] = a.accesses.length ? accessIds : [null];
  if (restriction.accessId === null && !accesses.includes(null)) accesses.push(null);
  const useResources =
    (s.settings.capabilities.includes("resources") && accessIds.length > 0) ||
    typeof restriction.resourceId === "string" ||
    typeof restriction.environmentId === "string";
  const resources = s.catalogs.resources.filter(
    r =>
      useResources &&
      !r.retired &&
      (!fixed || restriction.resourceId === undefined || restriction.resourceId === r.id)
  );
  const pairs: Context[] = resources.flatMap<Context>(r =>
    (r.environmentIds ?? []).length
      ? r
          .environmentIds!.filter(e => s.catalogs.environments.some(x => x.id === e && !x.retired))
          .map(environmentId => ({ resourceId: r.id, environmentId }))
      : r.environmentIds
        ? [{ resourceId: r.id, environmentId: null }]
        : []
  );
  // Null is a real explicit axis, not an escape from an unknown compatibility.
  // When an activity has accesses and physical resources, propose known physical options.
  if (
    !useResources ||
    restriction.resourceId === null ||
    (!s.catalogs.resources.length && restriction.resourceId === undefined)
  ) {
    pairs.push({ resourceId: null, environmentId: null });
    if (restriction.environmentId)
      pairs.push({ resourceId: null, environmentId: restriction.environmentId });
  }
  const all = accesses.flatMap(accessId => pairs.map(pair => ({ accessId, ...pair })));
  const options = fixed ? all.filter(c => matches(c, restriction)) : all;
  return options.sort((a, b) => key(a).localeCompare(key(b)));
}
export type ResourceUse = { last?: string; active: number };
export function physicalUse(s: SpaceDocument, day = localDay(), includePrivate = false) {
  const data = new Map<string, ResourceUse>();
  for (const r of s.catalogs.resources) data.set(r.id, { active: 0 });
  const add = (c: Context | undefined, dates: (string | undefined)[], active = false) => {
    const row = c?.resourceId ? data.get(c.resourceId) : undefined;
    if (!row) return;
    if (active) row.active++;
    for (const d of dates) if (d && d <= day && (!row.last || d > row.last)) row.last = d;
  };
  for (const a of s.activities) {
    if (a.private && !includePrivate && s.settings.hidePrivateByDefault !== false) continue;
    for (const run of a.executions) {
      if (run.state === "planned") continue;
      add(
        run.context,
        [
          run.contextSince ?? (!run.previousContexts.length ? run.startedOn : undefined),
          run.closedOn,
        ],
        run.state === "active"
      );
      for (const seg of run.previousContexts) add(seg.context, [seg.startedOn, seg.endedOn]);
    }
    for (const session of a.sessions) add(session.context, [session.on]);
  }
  return data;
}
export const daysBetween = (start: string, end: string) =>
  Math.floor((Date.parse(end) - Date.parse(start)) / 86400000);
export type Candidate = {
  activity: Activity;
  entry: QueueEntry;
  position: number;
  context: Context;
  score: number;
  reasons: string[];
  lastUse?: string;
};
export type QueueReview = {
  activity: Activity;
  entry: QueueEntry;
  position: number;
  candidates: Candidate[];
  reason?: string;
};
export function reviewQueue(
  s: SpaceDocument,
  day = localDay(),
  includePrivate = false
): QueueReview[] {
  const weights = { ...defaultWeights, ...s.settings.planning?.weights };
  const use = physicalUse(s, day, includePrivate);
  const byId = new Map(s.activities.map(a => [a.id, a]));
  return s.planning.queue.flatMap((entry, i) => {
    const activity = byId.get(entry.activityId);
    if (
      !activity ||
      activity.archived ||
      (activity.private && !includePrivate && s.settings.hidePrivateByDefault !== false)
    )
      return [];
    const row = { activity, entry, position: i + 1, candidates: [] as Candidate[] };
    const blocked =
      entry.intent !== "next" && entry.intent !== "repeat"
        ? "Intención no activa."
        : entry.deferredUntil && entry.deferredUntil > day
          ? "Aplazado hasta " + entry.deferredUntil + "."
          : activity.executions.some(r => r.state !== "closed")
            ? "Ya tiene un recorrido abierto; continúa o revisa el plan."
            : undefined;
    if (blocked) return [{ ...row, reason: blocked }];
    const contexts = contextsFor(s, activity, entry.assignment);
    const gates = contexts.map(context => ({
      context,
      gate: eligibility(s, activity, context, { kind: "activity" }, day),
    }));
    const usable = gates.filter(x => canUse(x.gate));
    if (!usable.length)
      return [
        {
          ...row,
          reason:
            gates.find(x => x.gate.kind === "unknown")?.gate.reason ??
            gates[0]?.gate.reason ??
            "No hay contexto compatible con la asignación. Revisa sus relaciones.",
        },
      ];
    row.candidates = usable.map(({ context }) => {
      const r = s.catalogs.resources.find(x => x.id === context.resourceId);
      const u = r ? use.get(r.id) : undefined;
      const recency = r
        ? u?.last
          ? Math.min(30, Math.max(0, daysBetween(u.last, day))) / 30
          : 1
        : 0;
      const order = 1 - i / Math.max(1, s.planning.queue.length);
      const busy = Math.min(u?.active ?? 0, 3) / 3;
      const preference =
        entry.assignment?.mode === "auto" &&
        Object.keys(entry.assignment.context ?? {}).length > 0 &&
        matches(context, entry.assignment.context ?? {})
          ? 0.35
          : 0;
      const score =
        weights.activityPriority * priorityValue[activity.priority] +
        weights.manualOrder * order +
        (r
          ? weights.resourceRecency * recency +
            weights.resourcePriority * priorityValue[r.priority] -
            weights.resourceBusy * busy
          : 0) +
        preference;
      const reasons = [`Prioridad de actividad: ${activity.priority}; puesto ${i + 1}.`];
      if (r)
        reasons.push(
          u?.last
            ? `Último uso registrado de ${r.name}: ${u.last}.`
            : `${r.name}: sin uso fechado registrado.`,
          `Prioridad de uso: ${r.priority}; ${u?.active ?? 0} en curso.`
        );
      else reasons.push("Sin recurso físico en esta opción.");
      if (preference) reasons.push("Coincide con tu preferencia automática.");
      if (entry.assignment?.mode === "fixed") reasons.push("Respeta la asignación fija.");
      return {
        activity,
        entry,
        position: i + 1,
        context,
        score,
        reasons,
        ...(u?.last ? { lastUse: u.last } : {}),
      };
    });
    return [row];
  });
}
// Select one context per activity; diversity applies to physical IDs, not OS or licenses.
export function recommendations(
  s: SpaceDocument,
  day = localDay(),
  includePrivate = false,
  rows = reviewQueue(s, day, includePrivate)
): Candidate[] {
  const limit = s.settings.planning?.recommendationCount ?? 5;
  const weight = s.settings.planning?.weights?.diversity ?? defaultWeights.diversity;
  const chosen: Candidate[] = [];
  const used = new Map<string, number>();
  const remaining = rows.filter(r => r.candidates.length).map(r => r.candidates);
  const compare = (a: Candidate, b: Candidate) =>
    b.score - a.score || a.position - b.position || key(a.context).localeCompare(key(b.context));
  while (remaining.length && chosen.length < limit) {
    let best: Candidate | undefined,
      bestIndex = -1;
    for (let i = 0; i < remaining.length; i++) {
      for (const c of remaining[i]) {
        const repeats = c.context.resourceId ? (used.get(c.context.resourceId) ?? 0) : 0;
        const adjusted = {
          ...c,
          score: c.score - weight * repeats,
          reasons: repeats
            ? [...c.reasons, `Rotación: recurso ya sugerido ${repeats} vez/veces en este grupo.`]
            : c.reasons,
        };
        if (!best || compare(adjusted, best) < 0) {
          best = adjusted;
          bestIndex = i;
        }
      }
    }
    if (!best) break;
    chosen.push(best);
    if (best.context.resourceId)
      used.set(best.context.resourceId, (used.get(best.context.resourceId) ?? 0) + 1);
    remaining.splice(bestIndex, 1);
  }
  return chosen;
}
export function assignmentLabel(s: SpaceDocument, a: Activity, context?: Context) {
  if (!context || !Object.keys(context).length) return "Sin preferencia de contexto";
  const access = a.accesses.find(x => x.id === context.accessId);
  return (
    [
      access?.label ?? s.catalogs.platforms.find(p => p.id === access?.platformId)?.name,
      s.catalogs.resources.find(r => r.id === context.resourceId)?.name,
      s.catalogs.environments.find(e => e.id === context.environmentId)?.name,
    ]
      .filter(Boolean)
      .join(" · ") || "No aplica"
  );
}
