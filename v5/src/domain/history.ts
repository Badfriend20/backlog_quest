import type { Activity, Context, Execution, Snapshot, SpaceDocument } from "./model";
export type HistoryFilter = {
  query?: string;
  dateFrom?: string;
  dateTo?: string;
  outcome?: "finished" | "completed" | "abandoned";
  platform?: string;
  resource?: string;
};
export type HistoryRow = { activity: Activity; run: Execution; captions: Snapshot[] };
const norm = (x: string) =>
  x
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es");
const dateMatches = (day: string | undefined, f: HistoryFilter) =>
  (!f.dateFrom && !f.dateTo) ||
  (!!day && (!f.dateFrom || day >= f.dateFrom) && (!f.dateTo || day <= f.dateTo));
export function historyRows(activities: Activity[], f: HistoryFilter = {}): HistoryRow[] {
  return activities
    .flatMap(activity =>
      activity.executions
        .filter(run => run.state === "closed")
        .map(run => ({
          activity,
          run,
          captions: [run.snapshot, ...run.previousContexts.map(c => c.snapshot)].filter(
            (x): x is Snapshot => !!x
          ),
        }))
    )
    .filter(
      ({ activity, run, captions }) =>
        dateMatches(run.closedOn, f) &&
        (!f.outcome || run.result?.outcome === f.outcome) &&
        ((!f.platform && !f.resource) ||
          captions.some(
            c =>
              (!f.platform || c.platformName === f.platform) &&
              (!f.resource || c.resourceName === f.resource)
          )) &&
        norm(
          [
            activity.title,
            run.label ?? "",
            run.notes ?? "",
            ...captions.flatMap(c => [
              c.activityTitle,
              c.partTitle ?? "",
              c.platformName ?? "",
              c.resourceName ?? "",
              c.environmentName ?? "",
              c.accessLabel ?? "",
            ]),
          ].join(" ")
        ).includes(norm(f.query ?? ""))
    )
    .sort(
      (a, b) =>
        (b.run.closedOn ?? "").localeCompare(a.run.closedOn ?? "") ||
        a.activity.title.localeCompare(b.activity.title, "es")
    );
}
export function untrackedHistory(activities: Activity[], f: HistoryFilter) {
  // Aggregate facts have no known date, context or outcome; never invent them.
  if (f.dateFrom || f.dateTo || f.outcome || f.platform || f.resource) return [];
  return activities.filter(
    a =>
      ((a.historicalFacts?.untrackedCompletions ?? 0) > 0 ||
        a.parts.some(p => (p.historicalFacts?.untrackedCompletions ?? 0) > 0)) &&
      norm([a.title, ...a.parts.map(p => p.title)].join(" ")).includes(norm(f.query ?? ""))
  );
}
export function realSessions(space: SpaceDocument, activities: Activity[], f: HistoryFilter) {
  const byResource = new Map<
    string,
    { name: string; labels: Set<string>; minutes: number; sessions: number; unknown: number }
  >();
  const resourceName = (context?: Context, snapshot?: Snapshot) =>
    snapshot?.resourceName ??
    (context?.resourceId
      ? space.catalogs.resources.find(x => x.id === context.resourceId)?.name
      : undefined) ??
    "Sin recurso registrado";
  for (const a of activities) {
    if (!norm(a.title).includes(norm(f.query ?? ""))) continue;
    for (const session of a.sessions) {
      if (!dateMatches(session.on, f)) continue;
      const r = resourceName(session.context, session.snapshot);
      // A session is an independent fact, not automatically attributed to the execution's
      // latest context or outcome.
      if (f.resource && f.resource !== r) continue;
      if (f.platform && f.platform !== session.snapshot?.platformName) continue;
      if (
        f.outcome &&
        a.executions.find(x => x.id === session.executionId)?.result?.outcome !== f.outcome
      )
        continue;
      const rid = session.context?.resourceId;
      const key = rid ? "id:" + rid : "label:" + r;
      const currentName = space.catalogs.resources.find(x => x.id === rid)?.name;
      const v = byResource.get(key) ?? {
        name: currentName ?? r,
        labels: new Set<string>(),
        minutes: 0,
        sessions: 0,
        unknown: 0,
      };
      v.labels.add(r);
      v.sessions++;
      if (session.minutes === undefined) v.unknown++;
      else v.minutes += session.minutes;
      byResource.set(key, v);
    }
  }
  return [...byResource]
    .map(([key, { labels, ...values }]) => ({ key, labels: [...labels].sort(), ...values }))
    .sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, "es"));
}
