import type { Activity, Filter, SavedView, SpaceDocument } from "./model";
import { completionCount, localDay, eligibility, canUse } from "./compatibility";
const recentDates = (a: Activity) =>
  [...a.executions.flatMap(x => [x.startedOn, x.closedOn]), ...a.sessions.map(x => x.on)].filter(
    (d): d is string => !!d
  );
const rank = { critical: 0, high: 1, normal: 2, low: 3 };
export function libraryResults(
  s: SpaceDocument,
  f: Filter,
  sort: SavedView["sort"] = "title"
): Activity[] {
  const q = f.query?.trim().toLocaleLowerCase();
  const queue = new Map(s.planning.queue.map((x, i) => [x.activityId, { entry: x, index: i }]));
  const lastDate = new Map<string, string>();
  const results = s.activities.filter(a => {
    if (!f.includeArchived && a.archived) return false;
    if (!f.includePrivate && (s.settings.hidePrivateByDefault ?? true) && a.private) return false;
    if (
      q &&
      ![
        a.title,
        a.kind ?? "",
        a.notes ?? "",
        ...(a.tags ?? []),
        ...a.parts.map(x => x.title),
        ...a.accesses.map(x => x.label ?? ""),
      ].some(v => v.toLocaleLowerCase().includes(q))
    )
      return false;
    if (f.tag && !a.tags?.includes(f.tag)) return false;
    if (f.priority && a.priority !== f.priority) return false;
    if (f.favoriteOnly && !a.favorite) return false;
    const entry = queue.get(a.id)?.entry;
    if (f.intent && (entry?.intent ?? "undecided") !== f.intent) return false;
    const dates = recentDates(a);
    if (
      (f.dateFrom || f.dateTo) &&
      !dates.some(d => (!f.dateFrom || d >= f.dateFrom) && (!f.dateTo || d <= f.dateTo))
    )
      return false;
    if (sort === "recent" || sort === "date") lastDate.set(a.id, dates.sort().at(-1) ?? "");
    if (f.eligibility) {
      const candidates = [
        ...a.executions
          .filter(x => x.state !== "closed")
          .map(x => ({ context: x.context, scope: x.scope })),
        ...(entry?.assignment?.context
          ? [{ context: entry.assignment.context, scope: { kind: "activity" } as const }]
          : []),
      ];
      const gates = (
        candidates.length ? candidates : [{ context: {}, scope: { kind: "activity" } as const }]
      ).map(x => eligibility(s, a, x.context, x.scope));
      const bucket = gates.some(canUse)
        ? "ready"
        : gates.some(e => e.kind === "unknown")
          ? "unknown"
          : "blocked";
      if (bucket !== f.eligibility) return false;
    }

    if (f.platformId && !a.accesses.some(x => x.platformId === f.platformId)) return false;
    if (
      f.partQuery &&
      !a.parts.some(p => p.title.toLocaleLowerCase().includes(f.partQuery!.toLocaleLowerCase()))
    )
      return false;
    if (
      f.state === "pending" &&
      (a.executions.some(x => x.state !== "closed") || completionCount(a) > 0)
    )
      return false;
    if (f.state === "credited" && completionCount(a) === 0) return false;
    if (
      f.state &&
      f.state !== "pending" &&
      f.state !== "credited" &&
      !a.executions.some(x => x.state === f.state)
    )
      return false;
    const ctx = [
      ...a.executions.map(x => x.context),
      ...a.executions.flatMap(x => x.previousContexts.map(y => y.context)),
      ...a.sessions.flatMap(x => (x.context ? [x.context] : [])),
      ...s.planning.queue
        .filter(x => x.activityId === a.id)
        .flatMap(x => (x.assignment?.context ? [x.assignment.context] : [])),
    ];
    if (
      (f.resourceId || f.environmentId) &&
      !ctx.some(
        c =>
          (!f.resourceId || c.resourceId === f.resourceId) &&
          (!f.environmentId || c.environmentId === f.environmentId)
      )
    )
      return false;
    if (f.availability) {
      const state =
        a.availability === "blocked"
          ? "blocked"
          : a.availability === "unknown"
            ? "unknown"
            : a.availableFrom && a.availableFrom > localDay()
              ? "future"
              : "ready";
      if (state !== f.availability) return false;
    }
    return true;
  });
  return results.sort(
    (a, b) =>
      (sort === "priority" ? rank[a.priority] - rank[b.priority] : 0) ||
      (sort === "manual"
        ? (queue.get(a.id)?.index ?? Infinity) - (queue.get(b.id)?.index ?? Infinity)
        : 0) ||
      (sort === "pending-title"
        ? Number(completionCount(a) > 0) - Number(completionCount(b) > 0)
        : 0) ||
      (sort === "date" || sort === "recent"
        ? (lastDate.get(b.id) ?? "").localeCompare(lastDate.get(a.id) ?? "")
        : 0) ||
      a.title.localeCompare(b.title, "es") ||
      a.id.localeCompare(b.id)
  );
}
