import { useState } from "react";
import type { Context, SpaceDocument } from "../domain/model";
import { completionCount, localDay } from "../domain/compatibility";
import { physicalUse, recommendations } from "../domain/planning";
import { calendar } from "../domain/agenda";
import { deferIntent } from "../application/planning";
import { Button, Empty, Field } from "./primitives";
import { InlinePriority, SuggestedCard } from "./planning-cards";
import { ActivityCardBase } from "./activity-card-base";
import { PeriodGoals } from "./period-goals";
import { priorityName } from "./core-shared";
import type { StageProps } from "./core-shared";
import { termsFor, lower, runStatus } from "./labels";

export function HomePage({
  space,
  onLibrary,
  onQueue,
  onOpen,
  onStart,
  ...props
}: {
  space: SpaceDocument;
  onLibrary: () => void;
  onQueue: () => void;
  onOpen: (aid: string, rid?: string) => void;
  onStart: (aid: string, c: Context) => void;
} & StageProps) {
  const [period, setPeriod] = useState(localDay().slice(0, 7));
  const v = termsFor(space),
    caps = space.settings.capabilities;
  const visible = space.activities.filter(
    a => !a.archived && (!a.private || space.settings.hidePrivateByDefault === false)
  );
  const open = visible.flatMap(a =>
    a.executions.filter(r => r.state === "active" || r.state === "paused").map(run => ({ a, run }))
  );
  const planned = visible.flatMap(a =>
    a.executions.filter(r => r.state === "planned").map(run => ({ a, run }))
  );
  const suggested =
    caps.includes("planning") && space.settings.planning?.autoSuggestNext !== false
      ? recommendations(space)
      : [];
  const use = physicalUse(space);
  const today =
    caps.includes("planning") && caps.includes("agenda")
      ? calendar(space, localDay(), 1)[0].items
      : [];
  const modules = space.settings.dashboardModules ?? [
    "metrics",
    "missions",
    "today",
    "rotation",
    "resources",
    "log",
  ];
  return (
    <>
      <h1>Inicio</h1>
      {modules.includes("missions") && (
        <section className="panel">
          <h2>Continuar</h2>
          {open.length ? (
            open.map(({ a, run }) => (
              <ActivityCardBase
                key={run.id}
                title={a.title}
                cover={a.cover}
                subtitle={runStatus(space, run)}
                accessory={<InlinePriority space={space} a={a} {...props} />}
                primaryAction={
                  <Button variant="primary" onClick={() => onOpen(a.id, run.id)}>
                    Continuar {lower(v.execution)}
                  </Button>
                }
              />
            ))
          ) : (
            <Empty
              title="Nada en curso"
              description="Inicia desde el detalle o prepara una opción de Lista."
            />
          )}
          {!!planned.length && (
            <>
              <h3>{v.missions} sin iniciar</h3>
              {planned.map(({ a, run }) => (
                <ActivityCardBase
                  key={run.id}
                  title={a.title}
                  cover={a.cover}
                  subtitle={runStatus(space, run)}
                  primaryAction={
                    <Button onClick={() => onOpen(a.id, run.id)}>Abrir {lower(v.execution)}</Button>
                  }
                />
              ))}
            </>
          )}
        </section>
      )}
      {!!today.length && modules.includes("today") && (
        <section className="panel">
          <h2>Hoy</h2>
          {today.map(({ activity, run, slot }) => (
            <div className="result-row" key={run.id + slot.id}>
              <span>{slot.name}</span>
              <Button onClick={() => onOpen(activity.id, run.id)}>{activity.title}</Button>
            </div>
          ))}
        </section>
      )}
      {caps.includes("planning") && modules.includes("rotation") && (
        <section className="panel">
          <h2>Próximos</h2>
          {suggested.length ? (
            suggested.map(c => (
              <SuggestedCard
                key={c.activity.id}
                c={c}
                space={space}
                onOpen={() => onOpen(c.activity.id)}
                onStart={() => onStart(c.activity.id, c.context)}
                onDefer={() => {
                  if (
                    window.confirm(
                      "¿Aplazar y mover a la posición configurada sin modificar el historial?"
                    )
                  )
                    void props.commit(w => deferIntent(w, c.activity.id), "Intención aplazada.");
                }}
                {...props}
              />
            ))
          ) : (
            <p>No hay sugerencias elegibles. Revisa Lista o la configuración de sugerencias.</p>
          )}
          <Button onClick={onQueue}>Abrir Lista</Button>
        </section>
      )}
      {modules.includes("resources") && caps.includes("resources") && (
        <section className="panel">
          <h2>Rotación de {lower(v.resources)}</h2>
          <Field label="Mes de uso real">
            <input type="month" value={period} onChange={e => setPeriod(e.target.value)} />
          </Field>
          {space.catalogs.resources
            .filter(r => !r.retired)
            .sort((a, b) => (use.get(a.id)?.last ?? "").localeCompare(use.get(b.id)?.last ?? ""))
            .map(r => (
              <div className="inset" key={r.id}>
                <strong>{r.name}</strong>
                <small>
                  {priorityName(space, r.priority)} ·{" "}
                  {use.get(r.id)?.last ?? "Sin uso fechado registrado"}
                </small>
                <small>{use.get(r.id)?.active ?? 0} en curso</small>
                {period && (
                  <small>
                    {visible
                      .flatMap(a => a.sessions)
                      .filter(
                        s =>
                          s.context?.resourceId === r.id &&
                          s.on?.startsWith(period) &&
                          s.minutes !== undefined
                      )
                      .reduce((n, s) => n + (s.minutes ?? 0), 0)}{" "}
                    min reales registrados en el mes
                  </small>
                )}
              </div>
            ))}
        </section>
      )}
      {modules.includes("metrics") && (
        <section className="panel">
          <h2>{space.space.name}</h2>
          <div className="metrics">
            <div>
              <strong>{visible.length}</strong>
              <small>{v.activities}</small>
            </div>
            <div>
              <strong>{visible.reduce((n, a) => n + completionCount(a), 0)}</strong>
              <small>Terminaciones acreditadas</small>
            </div>
          </div>
          <Button variant="primary" onClick={onLibrary}>
            Abrir {lower(v.collection)}
          </Button>
        </section>
      )}
      {caps.includes("goals") && <PeriodGoals space={space} {...props} />}
      {modules.includes("log") &&
        space.events.some(e => !e.activityId || visible.some(a => a.id === e.activityId)) && (
          <section className="panel">
            <h2>Registro</h2>
            {space.events
              .filter(e => !e.activityId || visible.some(a => a.id === e.activityId))
              .slice(-5)
              .reverse()
              .map(e => (
                <div key={e.id} className="inset">
                  <small>{e.at ?? "Sin fecha"}</small>
                  <p>{e.description}</p>
                  {e.activityId && visible.some(a => a.id === e.activityId) && (
                    <Button onClick={() => onOpen(e.activityId!)}>
                      {visible.find(a => a.id === e.activityId)!.title}
                    </Button>
                  )}
                </div>
              ))}
          </section>
        )}
    </>
  );
}
