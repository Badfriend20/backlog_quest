import type { Agenda, Duration, Execution, PeriodGoal, SpaceDocument } from "./model";
import { localDay } from "./compatibility";
export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
const weekday = (day: string) => new Date(day + "T00:00:00Z").getUTCDay() || 7;
export const beginningOfWeek = (day: string, startsOn: 1 | 7 = 1) =>
  addDays(day, -((weekday(day) - startsOn + 7) % 7));
export function occurs(agenda: Agenda, day: string, slotId: string) {
  if (agenda.notBefore && day < agenda.notBefore) return false;
  const exception = agenda.exceptions.find(x => x.on === day && x.slotId === slotId);
  return exception
    ? exception.action === "add"
    : agenda.recurrences.some(x => x.weekday === weekday(day) && x.slotId === slotId);
}
export function collides(a: Agenda, b: Agenda, day = localDay()) {
  const start = [day, a.notBefore, b.notBefore]
    .filter((x): x is string => !!x)
    .sort()
    .at(-1)!;
  const shared = a.recurrences.filter(x =>
    b.recurrences.some(y => x.weekday === y.weekday && x.slotId === y.slotId)
  );
  const future = [...a.exceptions, ...b.exceptions].filter(x => x.on >= start);
  // Any shared infinite weekly rule eventually collides after the last finite exception.
  if (shared.length) return true;
  return future.some(x => occurs(a, x.on, x.slotId) && occurs(b, x.on, x.slotId));
}
export function agendaConflicts(s: SpaceDocument, rid: string, agenda: Agenda, day = localDay()) {
  return s.activities
    .filter(a => !a.archived)
    .flatMap(a =>
      a.executions
        .filter(
          r =>
            r.id !== rid &&
            (r.state === "planned" || r.state === "active") &&
            r.agenda &&
            collides(agenda, r.agenda, day)
        )
        .map(r => ({ activity: a, run: r }))
    );
}
export function calendar(s: SpaceDocument, start = localDay(), days = 7, includePrivate = false) {
  const runs = s.activities
    .filter(
      a =>
        !a.archived && (!a.private || includePrivate || s.settings.hidePrivateByDefault === false)
    )
    .flatMap(a =>
      a.executions
        .filter(r => (r.state === "active" || r.state === "planned") && r.agenda)
        .map(run => ({ activity: a, run }))
    );
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(start, i);
    return {
      day,
      items: runs
        .flatMap(({ activity, run }) =>
          s.catalogs.slots
            .filter(slot => !slot.retired && occurs(run.agenda!, day, slot.id))
            .map(slot => ({
              activity,
              run,
              slot,
              estimate:
                run.agenda!.exceptions.find(x => x.on === day && x.slotId === slot.id)?.estimate ??
                run.agenda!.estimate,
            }))
        )
        .sort(
          (a, b) =>
            (a.slot.startsAt ?? "").localeCompare(b.slot.startsAt ?? "") ||
            a.slot.name.localeCompare(b.slot.name)
        ),
    };
  });
}
export function estimateTotals(items: { estimate?: Duration }[]) {
  return items.reduce(
    (acc, item) => {
      if (item.estimate) {
        acc.min += item.estimate.minMinutes;
        acc.max += item.estimate.maxMinutes;
        acc.estimated++;
      } else acc.unknown++;
      return acc;
    },
    { min: 0, max: 0, estimated: 0, unknown: 0 }
  );
}
export function assertAgendaAvailable(s: SpaceDocument, run: Execution) {
  if (!run.agenda) return;
  const ids = [...run.agenda.recurrences, ...run.agenda.exceptions].map(x => x.slotId);
  if (ids.some(x => !s.catalogs.slots.some(slot => slot.id === x && !slot.retired)))
    throw Error("La agenda contiene una franja retirada. Corrige o quita la agenda.");
  if (agendaConflicts(s, run.id, run.agenda).length)
    throw Error("La agenda coincide con otro plan. Revisa sus franjas antes de continuar.");
}
export function periodValue(s: SpaceDocument, goal: PeriodGoal) {
  const dates = (d?: string) => d && d.startsWith(goal.period);
  return s.activities
    .filter(a => !a.private || s.settings.hidePrivateByDefault === false)
    .reduce(
      (sum, a) =>
        sum +
        (goal.metric === "completed"
          ? a.executions.filter(
              r => r.state === "closed" && r.result?.credit === "activity" && dates(r.closedOn)
            ).length
          : a.sessions
              .filter(x => dates(x.on))
              .reduce((n, x) => n + (goal.metric === "sessions" ? 1 : (x.minutes ?? 0)), 0)),
      0
    );
}
