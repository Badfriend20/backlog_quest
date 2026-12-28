import { termsFor, lower, runStatus } from "./labels";
import { useMemo, useState } from "react";
import type { SpaceDocument } from "../domain/model";
import { completionCount, snapshotFor } from "../domain/compatibility";
import { Button, Empty, Field } from "./primitives";
import { CalendarView } from "./agenda-page";
import { Check } from "./core-shared";
import type { StageProps } from "./core-shared";
import { InlinePriority } from "./queue-page";
export function RunLibrary({
  space,
  onOpen,
  ...props
}: {
  space: SpaceDocument;
  onOpen: (aid: string, rid: string) => void;
} & StageProps) {
  const [mode, setMode] = useState<"open" | "history" | "agenda">("open"),
    [query, setQuery] = useState(""),
    [showPrivate, setPrivate] = useState(false),
    [showArchived, setArchived] = useState(false);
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
  const rows = activities
    .flatMap(a =>
      a.executions
        .filter(x => (mode === "open" ? x.state !== "closed" : x.state === "closed"))
        .filter(x =>
          [a.title, x.label ?? "", x.snapshot?.activityTitle ?? "", x.snapshot?.resourceName ?? ""]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase())
        )
        .map(x => ({
          a,
          x,
          caption: x.state === "planned" ? snapshotFor(space, a, x.scope, x.context) : x.snapshot,
        }))
    )
    .sort(
      (a, b) =>
        (b.x.closedOn ?? b.x.startedOn ?? "").localeCompare(a.x.closedOn ?? a.x.startedOn ?? "") ||
        a.a.title.localeCompare(b.a.title)
    );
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
          onClick={() => setMode("open")}
        >
          En curso
        </Button>
        <Button
          aria-pressed={mode === "history"}
          variant={mode === "history" ? "primary" : "secondary"}
          onClick={() => setMode("history")}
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
              <input value={query} onChange={e => setQuery(e.target.value)} />
            </Field>
            <div className="actions">
              <Check label="Privados" checked={showPrivate} onChange={setPrivate} />
              <Check label="Archivados" checked={showArchived} onChange={setArchived} />
            </div>
          </section>
          {mode === "history" && (
            <div className="panel metrics">
              <div>
                <strong>{activities.reduce((n, a) => n + completionCount(a), 0)}</strong>
                <small>Terminaciones acreditadas</small>
              </div>
              <div>
                <strong>
                  {activities.reduce(
                    (n, a) => n + a.sessions.reduce((x, s) => x + (s.minutes ?? 0), 0),
                    0
                  )}
                </strong>
                <small>Minutos reales registrados</small>
              </div>
            </div>
          )}
          {rows.length ? (
            rows.map(({ a, x, caption }) => (
              <article className="panel" key={x.id}>
                <strong>{x.snapshot?.activityTitle ?? a.title}</strong>
                <small>
                  {x.label ?? x.snapshot?.partTitle ?? "Alcance completo"} · {runStatus(space, x)}
                </small>
                <p>
                  {x.state === "planned" ? "Previsto: " : ""}
                  {[caption?.platformName, caption?.resourceName, caption?.environmentName]
                    .filter(Boolean)
                    .join(" · ") || "Sin contexto registrado"}
                </p>
                <small>{x.closedOn ?? x.startedOn ?? "Sin fecha conocida"}</small>
                {mode === "open" && <InlinePriority space={space} a={a} {...props} />}
                <Button onClick={() => onOpen(a.id, x.id)}>
                  Abrir {lower(termsFor(space).execution)}
                </Button>
              </article>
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
          {mode === "history" &&
            activities
              .filter(a => (a.historicalFacts?.untrackedCompletions ?? 0) > 0)
              .map(a => (
                <article className="panel" key={a.id}>
                  <strong>{a.title}</strong>
                  <p>
                    {a.historicalFacts!.untrackedCompletions} terminaciones históricas sin ejecución
                    individual
                  </p>
                  {a.historicalFacts?.notes && <small>{a.historicalFacts.notes}</small>}
                </article>
              ))}
        </>
      )}
    </>
  );
}
