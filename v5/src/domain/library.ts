import type { Activity, Filter, SavedView, SpaceDocument } from "./model";
import { completionCount, localDay } from "./compatibility";
const rank = { critical: 0, high: 1, normal: 2, low: 3 };
export function libraryResults(
  s: SpaceDocument,
  f: Filter,
  sort: SavedView["sort"] = "title"
): Activity[] {
  const q = f.query?.trim().toLocaleLowerCase();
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
      a.title.localeCompare(b.title, "es") ||
      a.id.localeCompare(b.id)
  );
}
