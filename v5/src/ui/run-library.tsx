import { termsFor, lower, runStatus } from "./labels";
import { useMemo, useState } from "react";
import type { SpaceDocument } from "../domain/model";
import { snapshotFor } from "../domain/compatibility";
import { Button, Empty, Field } from "./primitives";
import { CalendarView } from "./agenda-page";
import { Check } from "./core-shared";
import type { StageProps } from "./core-shared";
import { historyRows, realSessions, untrackedHistory } from "../domain/history";
import type { HistoryFilter } from "../domain/history";
import { useViewState } from "./view-state";
import { InlinePriority } from "./planning-cards";
import { ActivityCardBase } from "./activity-card-base";
export function RunLibrary({
  space,
  onOpen,
  ...props
}: {
  space: SpaceDocument;
  onOpen: (aid: string, rid: string) => void;
} & StageProps) {
  const [mode, setMode] = useViewState<"open" | "history" | "agenda">(
      space.space.id,
      "runs-mode",
      "open"
    ),
    [query, setQuery] = useViewState(space.space.id, "runs-query", ""),
    [showPrivate, setPrivate] = useViewState(space.space.id, "runs-private", false),
    [showArchived, setArchived] = useViewState(space.space.id, "runs-archived", false);
  const [filters, setFilters] = useViewState<HistoryFilter>(space.space.id, "history-filters", {});
  const [group, setGroup] = useViewState<"date" | "activity" | "resource">(
    space.space.id,
    "history-group",
    "date"
  );
  const [page, setPage] = useState(0);
  const planning = space.settings.capabilities.includes("planning");
  const agenda = planning && space.settings.capabilities.includes("agenda");
  const activities = useMemo(
    () =>
      space.activities.filter(
        a =>
          (showPrivate || space.settings.hidePrivateByDefault === false || !a.private) &&
          (showArchived || !a.archived)
      ),
    [space, showPrivate, showArchived]
  );
  const historyFilter = { ...filters, query };
  const history = historyRows(activities, historyFilter);
  const old = untrackedHistory(activities, historyFilter);
  const use = realSessions(space, activities, historyFilter);
  const allHistory = historyRows(activities);
  const resources = [
    ...new Set(
      allHistory
        .flatMap(r => r.captions.flatMap(c => (c.resourceName ? [c.resourceName] : [])))
        .concat(realSessions(space, activities, {}).flatMap(x => x.labels))
    ),
  ].sort();
  const platforms = [
    ...new Set(
      allHistory
        .flatMap(r => r.captions.flatMap(c => (c.platformName ? [c.platformName] : [])))
        .concat(
          activities.flatMap(a =>
            a.sessions.flatMap(x => (x.snapshot?.platformName ? [x.snapshot.platformName] : []))
          )
        )
    ),
  ].sort();
  const patch = (p: Partial<HistoryFilter>) => {
    setFilters(x => ({ ...x, ...p }));
    setPage(0);
  };
  const rows =
    mode === "history"
      ? history.map(({ activity: a, run: x }) => ({ a, x, caption: x.snapshot }))
      : activities
          .flatMap(a =>
            a.executions
              .filter(x => (mode === "open" ? x.state !== "closed" : x.state === "closed"))
              .filter(x =>
                [
                  a.title,
                  x.label ?? "",
                  x.snapshot?.activityTitle ?? "",
                  x.snapshot?.resourceName ?? "",
                ]
                  .join(" ")
                  .toLowerCase()
                  .includes(query.toLowerCase())
              )
              .map(x => ({
                a,
                x,
                caption:
                  x.state === "planned" ? snapshotFor(space, a, x.scope, x.context) : x.snapshot,
              }))
          )
          .sort(
            (a, b) =>
              (b.x.closedOn ?? b.x.startedOn ?? "").localeCompare(
                a.x.closedOn ?? a.x.startedOn ?? ""
              ) || a.a.title.localeCompare(b.a.title)
          );
  const groupKey = (row: (typeof rows)[number]) =>
    group === "activity"
      ? row.a.title
      : group === "resource"
        ? (row.caption?.resourceName ?? "Sin recurso registrado")
        : (row.x.closedOn?.slice(0, 7) ?? "Sin fecha conocida");
  const ordered =
    mode === "history" && group !== "date"
      ? [...rows].sort((a, b) => groupKey(a).localeCompare(groupKey(b), "es"))
      : rows;
  const current = Math.min(page, Math.max(0, Math.ceil(ordered.length / 36) - 1));
  const visible = ordered.slice(current * 36, current * 36 + 36);
  return (
    <>
      <h1>
        {planning
          ? "Plan"
          : (space.settings.vocabulary?.executions ??
            (space.settings.profile === "reading" || space.settings.profile === "learning"
              ? termsFor(space).executions
              : "Actividad"))}
      </h1>
      <div className="segmented">
        <Button
          aria-pressed={mode === "open"}
          variant={mode === "open" ? "primary" : "secondary"}
          onClick={() => {
            setMode("open");
            setPage(0);
          }}
        >
          En curso
        </Button>
        <Button
          aria-pressed={mode === "history"}
          variant={mode === "history" ? "primary" : "secondary"}
          onClick={() => {
            setMode("history");
            setPage(0);
          }}
        >
          Historial
        </Button>
        {agenda && (
          <Button
            aria-pressed={mode === "agenda"}
            variant={mode === "agenda" ? "primary" : "secondary"}
            onClick={() => setMode("agenda")}
          >
            Agenda
          </Button>
        )}
      </div>
      {mode === "agenda" && agenda ? (
        <CalendarView space={space} onOpen={onOpen} />
      ) : (
        <>
          <section className="panel">
            <Field label={`Buscar ${lower(termsFor(space).executions)}`}>
              <input
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
              />
            </Field>
            <div className="actions">
              <Check label="Privados" checked={showPrivate} onChange={setPrivate} />
              <Check label="Archivados" checked={showArchived} onChange={setArchived} />
            </div>
          </section>
          {mode === "history" && (
            <>
              <section className="panel">
                <h2>Filtros de historial</h2>
                <div className="fields">
                  <Field label="Fecha de cierre desde">
                    <input
                      type="date"
                      value={filters.dateFrom ?? ""}
                      onChange={e => patch({ dateFrom: e.target.value })}
                    />
                  </Field>
                  <Field label="Fecha de cierre hasta">
                    <input
                      type="date"
                      value={filters.dateTo ?? ""}
                      onChange={e => patch({ dateTo: e.target.value })}
                    />
                  </Field>
                  <Field label="Resultado">
                    <select
                      value={filters.outcome ?? ""}
                      onChange={e =>
                        patch({
                          outcome: (e.target.value || undefined) as HistoryFilter["outcome"],
                        })
                      }
                    >
                      <option value="">Todos</option>
                      <option value="finished">Terminada</option>
                      <option value="completed">Completada</option>
                      <option value="abandoned">Abandonada</option>
                    </select>
                  </Field>
                  <Field label={termsFor(space).platform}>
                    <select
                      value={filters.platform ?? ""}
                      onChange={e => patch({ platform: e.target.value })}
                    >
                      <option value="">Todas</option>
                      {platforms.map(x => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label={termsFor(space).resource}>
                    <select
                      value={filters.resource ?? ""}
                      onChange={e => patch({ resource: e.target.value })}
                    >
                      <option value="">Todos</option>
                      {resources.map(x => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Agrupar historial">
                    <select
                      value={group}
                      onChange={e => {
                        setGroup(e.target.value as typeof group);
                        setPage(0);
                      }}
                    >
                      <option value="date">Mes de cierre</option>
                      <option value="activity">{termsFor(space).activity}</option>
                      <option value="resource">{termsFor(space).resource} final</option>
                    </select>
                  </Field>
                </div>
                <Button
                  onClick={() => {
                    setFilters({});
                    setQuery("");
                    setPage(0);
                  }}
                >
                  Limpiar filtros
                </Button>
              </section>
              <section className="panel">
                <h2>Resumen filtrado</h2>
                <p>
                  {history.filter(r => r.run.result?.credit === "activity").length +
                    old.reduce(
                      (sum, a) => sum + (a.historicalFacts?.untrackedCompletions ?? 0),
                      0
                    )}{" "}
                  terminaciones acreditadas ·{" "}
                  {history.filter(r => r.run.result?.credit === "part").length +
                    old.reduce(
                      (sum, a) =>
                        sum +
                        a.parts.reduce(
                          (n, p) => n + (p.historicalFacts?.untrackedCompletions ?? 0),
                          0
                        ),
                      0
                    )}{" "}
                  créditos de parte
                </p>
                <p>
                  {use.reduce((sum, x) => sum + x.minutes, 0)} min reales registrados ·{" "}
                  {use.reduce((sum, x) => sum + x.sessions, 0)} sesiones
                </p>
                <details>
                  <summary>Uso real por recurso</summary>
                  {use.length ? (
                    use.map(x => (
                      <p key={x.key}>
                        {x.name}
                        {use.filter(y => y.name === x.name).length > 1
                          ? " (" + x.key.slice(-8) + ")"
                          : ""}
                        : {x.minutes} min · {x.sessions} sesiones
                        {x.unknown ? " · " + x.unknown + " sin duración" : ""}
                      </p>
                    ))
                  ) : (
                    <p>No hay sesiones que coincidan.</p>
                  )}
                  <small>
                    Las fechas de sesiones se filtran por su fecha real; no se deduce duración de
                    las agendas ni se atribuye a una máquina sin un registro.
                  </small>
                </details>
              </section>
            </>
          )}
          {rows.length ? (
            visible.map(({ a, x, caption }, i) => (
              <div key={x.id}>
                {mode === "history" &&
                  (i === 0 || groupKey(visible[i - 1]) !== groupKey(visible[i])) && (
                    <h2>{groupKey(visible[i])}</h2>
                  )}
                <ActivityCardBase
                  className="plan-card"
                  title={x.snapshot?.activityTitle ?? a.title}
                  cover={a.cover}
                  subtitle={`${x.label ?? x.snapshot?.partTitle ?? "Alcance completo"} · ${runStatus(space, x)}`}
                  accessory={mode === "open" && <InlinePriority space={space} a={a} {...props} />}
                  primaryAction={
                    <Button onClick={() => onOpen(a.id, x.id)}>
                      Abrir {lower(termsFor(space).execution)}
                    </Button>
                  }
                >
                  <p>
                    {x.state === "planned" ? "Previsto: " : ""}
                    {[caption?.platformName, caption?.resourceName, caption?.environmentName]
                      .filter(Boolean)
                      .join(" · ") || "Sin contexto registrado"}
                  </p>
                  <small>{x.closedOn ?? x.startedOn ?? "Sin fecha conocida"}</small>
                </ActivityCardBase>
              </div>
            ))
          ) : (
            <Empty
              title={
                mode === "open"
                  ? `Sin ${lower(termsFor(space).executions)} en curso`
                  : "Sin historial"
              }
              description={`Puedes crear registros desde el detalle de ${lower(termsFor(space).activity)}.`}
            />
          )}
          {ordered.length > 36 && (
            <div className="actions">
              <Button disabled={current === 0} onClick={() => setPage(current - 1)}>
                Anterior
              </Button>
              <span>
                Página {current + 1} de {Math.ceil(ordered.length / 36)}
              </span>
              <Button
                disabled={(current + 1) * 36 >= ordered.length}
                onClick={() => setPage(current + 1)}
              >
                Siguiente
              </Button>
            </div>
          )}
          {mode === "history" &&
            old.map(a => (
              <ActivityCardBase className="plan-card" key={a.id} title={a.title} cover={a.cover}>
                {!!a.historicalFacts?.untrackedCompletions && (
                  <p>
                    {a.historicalFacts.untrackedCompletions} terminaciones históricas sin ejecución
                    individual
                  </p>
                )}
                {a.parts
                  .filter(p => p.historicalFacts?.untrackedCompletions)
                  .map(p => (
                    <p key={p.id}>
                      {p.title}: {p.historicalFacts?.untrackedCompletions} créditos históricos de
                      parte sin ejecución individual
                    </p>
                  ))}
                {a.historicalFacts?.notes && <small>{a.historicalFacts.notes}</small>}
              </ActivityCardBase>
            ))}
        </>
      )}
    </>
  );
}
