import { termsFor, lower, runStatus } from "./labels";
import { useState } from "react";
import type {
  Activity,
  Context,
  Execution,
  Result,
  Scope,
  SpaceDocument,
  Progress,
  Session,
} from "../domain/model";
import { canUse, eligibility, localDay, snapshotFor } from "../domain/compatibility";
import type { NewRun } from "../application/core";
import { id } from "../application/commands";
import { Button, Field } from "./primitives";
import { Check, ContextFields } from "./core-shared";
import { ProgressEditor } from "./detail-editors";

export function RunCard({
  run,
  space,
  activity,
  onEdit,
}: {
  run: Execution;
  space: SpaceDocument;
  activity: Activity;
  onEdit: () => void;
}) {
  const caption =
    run.state === "planned" ? snapshotFor(space, activity, run.scope, run.context) : run.snapshot;
  return (
    <div className="inset">
      <strong>
        {run.label ??
          (run.scope.kind === "activity" ? "Alcance completo" : (caption?.partTitle ?? "Parte"))}
      </strong>
      <span className="pill">{runStatus(space, run)}</span>
      <p>
        {run.state === "planned" ? "Previsto: " : ""}
        {[
          caption?.accessLabel ?? caption?.platformName,
          caption?.resourceName,
          caption?.environmentName,
        ]
          .filter(Boolean)
          .join(" · ") || "Sin contexto registrado"}
      </p>
      {run.progress?.checkpoint && <small>{run.progress.checkpoint}</small>}
      <small>
        {run.startedOn ?? "Inicio sin fecha"}
        {run.closedOn ? " → " + run.closedOn : ""}
        {run.previousContexts.length
          ? " · " + run.previousContexts.length + " contextos anteriores"
          : ""}
      </small>
      <Button onClick={onEdit}>Ver {lower(termsFor(space).execution)}</Button>
    </div>
  );
}
export function ResultFields({
  space,
  scope,
  value,
  onChange,
}: {
  space: SpaceDocument;
  scope: Scope;
  value: Result;
  onChange: (v: Result) => void;
}) {
  return (
    <>
      <Field label="Resultado">
        <select
          value={value.outcome}
          onChange={e => {
            const outcome = e.target.value as Result["outcome"];
            onChange({ outcome, credit: outcome === "abandoned" ? "none" : value.credit });
          }}
        >
          <option value="finished">{termsFor(space).statusFinished}</option>
          <option value="completed">{termsFor(space).statusCompleted}</option>
          <option value="abandoned">{termsFor(space).statusAbandoned}</option>
        </select>
      </Field>
      <Field label="Crédito de terminación">
        <select
          value={value.credit}
          disabled={value.outcome === "abandoned"}
          onChange={e => onChange({ ...value, credit: e.target.value as Result["credit"] })}
        >
          <option value="none">Sin crédito</option>
          <option value="activity">Alcance completo</option>
          {scope.kind === "part" && <option value="part">Solo esta parte</option>}
        </select>
      </Field>
    </>
  );
}
export function NewRunEditor({
  space,
  activity,
  busy,
  onSave,
  initialContext,
}: {
  space: SpaceDocument;
  activity: Activity;
  busy: boolean;
  initialContext?: Context;
  onSave: (
    v: NewRun,
    mode: "active" | "planned" | "closed",
    past?: { result: Result; closedOn?: string }
  ) => void;
}) {
  const [mode, setMode] = useState<"active" | "planned" | "closed">("active"),
    [scope, setScope] = useState<Scope>({ kind: "activity" }),
    [context, setContext] = useState<Context>(initialContext ?? {}),
    [label, setLabel] = useState(""),
    [notes, setNotes] = useState(""),
    [progress, setProgress] = useState<Progress>(),
    [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [result, setResult] = useState<Result>({ outcome: "finished", credit: "activity" });
  const gate = eligibility(space, activity, context, scope);
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const draft: NewRun = {
          scope,
          context,
          ...(label.trim() ? { label: label.trim() } : {}),
          ...(notes ? { notes } : {}),
          ...(progress ? { progress } : {}),
          ...(start ? { startedOn: start } : {}),
        };
        onSave(
          draft,
          mode,
          mode === "closed" ? { result, ...(end ? { closedOn: end } : {}) } : undefined
        );
      }}
    >
      <Field label="Qué quieres hacer">
        <select value={mode} onChange={e => setMode(e.target.value as typeof mode)}>
          <option value="active">Empezar ahora</option>
          <option value="planned">Preparar para después</option>
          <option value="closed">Registrar algo que ya ocurrió</option>
        </select>
      </Field>
      <Field label="Ámbito">
        <select
          value={scope.kind === "activity" ? "@all" : scope.partId}
          onChange={e => {
            const v = e.target.value;
            setScope(v === "@all" ? { kind: "activity" } : { kind: "part", partId: v });
            setResult(x => ({
              ...x,
              credit: x.outcome === "abandoned" ? "none" : v === "@all" ? "activity" : "part",
            }));
          }}
        >
          <option value="@all">Alcance completo</option>
          {activity.parts
            .filter(x => !x.retired || mode === "closed")
            .map(p => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
        </select>
      </Field>
      <Field label={`Nombre de ${lower(termsFor(space).execution)} (opcional)`}>
        <input value={label} onChange={e => setLabel(e.target.value)} />
      </Field>
      <details open={activity.accesses.length > 0}>
        <summary>Contexto opcional</summary>
        <ContextFields
          space={space}
          activity={activity}
          value={context}
          onChange={setContext}
          allowRetired={mode === "closed"}
        />
      </details>
      {mode !== "closed" && (
        <p
          className={canUse(gate) ? "notice notice--success" : "notice notice--warning"}
          role="status"
        >
          {gate.reason}
          {mode === "planned" && !canUse(gate)
            ? " Puedes guardar el plan; la condición deberá resolverse al iniciar."
            : ""}
        </p>
      )}
      {mode === "closed" && (
        <>
          <Field label="Fecha de inicio conocida">
            <input type="date" value={start} onChange={e => setStart(e.target.value)} />
          </Field>
          <Field label="Fecha de cierre conocida">
            <input type="date" value={end} onChange={e => setEnd(e.target.value)} />
          </Field>
          <ResultFields space={space} scope={scope} value={result} onChange={setResult} />
        </>
      )}
      <Field label="Notas">
        <textarea value={notes} onChange={e => setNotes(e.target.value)} />
      </Field>
      {space.settings.capabilities.includes("progress") && (
        <ProgressEditor value={progress} onChange={setProgress} />
      )}
      <Button
        variant="primary"
        type="submit"
        disabled={busy || (mode === "active" && !canUse(gate))}
      >
        {mode === "active"
          ? "Iniciar"
          : mode === "planned"
            ? "Guardar plan"
            : "Registrar resultado"}
      </Button>
    </form>
  );
}
export function RunContextEditor({
  space,
  activity,
  run,
  busy,
  onSave,
}: {
  space: SpaceDocument;
  activity: Activity;
  run: Execution;
  busy: boolean;
  onSave: (c: Context, mode: "correct" | "change", continuity: boolean, day?: string) => void;
}) {
  const [context, setContext] = useState(run.context),
    [mode, setMode] = useState<"correct" | "change">(
      run.state === "closed" || run.state === "planned" ? "correct" : "change"
    ),
    [continuity, setContinuity] = useState(false),
    [day, setDay] = useState(localDay());
  const gate = eligibility(space, activity, context, run.scope);
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSave(context, mode, continuity, day || undefined);
      }}
    >
      {run.state !== "closed" && run.state !== "planned" && (
        <Field label="Para qué cambiar">
          <select value={mode} onChange={e => setMode(e.target.value as typeof mode)}>
            <option value="change">Cambió realmente; conservar continuidad</option>
            <option value="correct">Corregir información errónea</option>
          </select>
        </Field>
      )}
      <ContextFields
        space={space}
        activity={activity}
        value={context}
        onChange={setContext}
        allowRetired={mode === "correct" && run.state !== "planned"}
      />
      {mode === "change" && (
        <>
          <Check
            label="Confirmo que es la misma ejecución y conserva su progreso"
            checked={continuity}
            onChange={setContinuity}
          />
          <Field label="Fecha del cambio conocida">
            <input type="date" value={day} onChange={e => setDay(e.target.value)} />
          </Field>
          <p role="status">{gate.reason}</p>
        </>
      )}
      <p>
        {mode === "change"
          ? "Se conserva el contexto anterior como hecho histórico."
          : "No se crea una sesión, segmento ni fecha nueva."}
      </p>
      <Button
        type="submit"
        variant="primary"
        disabled={busy || (mode === "change" && (!continuity || !canUse(gate)))}
      >
        Guardar contexto
      </Button>
    </form>
  );
}
export function CloseRunEditor({
  space,
  run,
  activity,
  busy,
  onSave,
}: {
  space: SpaceDocument;
  run: Execution;
  activity: Activity;
  busy: boolean;
  onSave: (
    r: Result,
    date?: string,
    disposition?: "keep" | "repeat" | "later" | "remove",
    confirmedPins?: boolean
  ) => void;
}) {
  const [result, setResult] = useState<Result>(
      run.result ?? {
        outcome: "finished",
        credit: run.scope.kind === "activity" ? "activity" : "part",
      }
    ),
    [day, setDay] = useState(run.closedOn ?? (run.state === "closed" ? "" : localDay())),
    [disposition, setDisposition] = useState<"keep" | "repeat" | "later" | "remove">("keep"),
    [confirmed, setConfirmed] = useState(false);
  const showDisposition =
    space.settings.capabilities.includes("planning") &&
    run.state !== "closed" &&
    result.credit === "activity";
  const index = space.planning.queue.findIndex(q => q.activityId === activity.id);
  const pins = index >= 0 ? space.planning.queue.slice(index).filter(q => q.pinned).length : 0;
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSave(result, day || undefined, showDisposition ? disposition : "keep", confirmed);
      }}
    >
      <ResultFields space={space} scope={run.scope} value={result} onChange={setResult} />
      <Field label="Fecha de cierre conocida">
        <input type="date" value={day} onChange={e => setDay(e.target.value)} />
      </Field>
      <p>
        El crédito se aplica solo al ámbito elegido. No se duplicará la ejecución ni se moverá la
        lista automáticamente.
      </p>
      {showDisposition && (
        <Field label="Intención futura">
          <select
            value={disposition}
            onChange={e => {
              setDisposition(e.target.value as typeof disposition);
              setConfirmed(false);
            }}
          >
            <option value="keep">Mantener Lista sin cambios</option>
            <option value="repeat">Volver a hacer</option>
            <option value="later">Dejar para después</option>
            {index >= 0 && <option value="remove">Quitar de Lista</option>}
          </select>
        </Field>
      )}
      {showDisposition && activity.repeatPreference && activity.repeatPreference !== "ask" && (
        <p>
          Preferencia registrada:{" "}
          {activity.repeatPreference === "repeat"
            ? "volver a hacer"
            : activity.repeatPreference === "later"
              ? "dejar para después"
              : "no repetir"}
          . Elige qué hacer esta vez.
        </p>
      )}
      {showDisposition && disposition === "remove" && pins > 0 && (
        <Check
          label={`Confirmar compactación de ${pins} puestos fijos`}
          checked={confirmed}
          onChange={setConfirmed}
        />
      )}
      <Button
        type="submit"
        variant="primary"
        disabled={busy || (showDisposition && disposition === "remove" && pins > 0 && !confirmed)}
      >
        Guardar resultado
      </Button>
    </form>
  );
}
export function RunProgressEditor({
  run,
  busy,
  onSave,
}: {
  run: Execution;
  busy: boolean;
  onSave: (p: Progress | undefined, n: string) => void;
}) {
  const [progress, setProgress] = useState(run.progress),
    [notes, setNotes] = useState(run.notes ?? "");
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSave(progress, notes);
      }}
    >
      <ProgressEditor value={progress} onChange={setProgress} />
      <Field label="Notas">
        <textarea value={notes} onChange={e => setNotes(e.target.value)} />
      </Field>
      <Button variant="primary" type="submit" disabled={busy}>
        Guardar progreso
      </Button>
    </form>
  );
}
export function SessionEditor({
  space,
  activity,
  session,
  busy,
  onSave,
}: {
  space: SpaceDocument;
  activity: Activity;
  session?: Session;
  busy: boolean;
  onSave: (v: Session) => void;
}) {
  const [day, setDay] = useState(session?.on ?? ""),
    [minutes, setMinutes] = useState(session?.minutes === undefined ? "" : String(session.minutes)),
    [notes, setNotes] = useState(session?.notes ?? ""),
    [context, setContext] = useState<Context>(session?.context ?? {}),
    [execution, setExecution] = useState(session?.executionId ?? "");
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSave({
          id: session?.id ?? id(),
          ...(day ? { on: day } : {}),
          ...(minutes !== "" ? { minutes: Number(minutes) } : {}),
          ...(notes ? { notes } : {}),
          ...(execution ? { executionId: execution } : {}),
          ...(Object.keys(context).length ? { context } : {}),
        });
      }}
    >
      <Field label={`${termsFor(space).execution} vinculada (opcional)`}>
        <select value={execution} onChange={e => setExecution(e.target.value)}>
          <option value="">Sin ejecución</option>
          {activity.executions
            .filter(x => x.state !== "planned")
            .map(x => (
              <option key={x.id} value={x.id}>
                {x.label ?? runStatus(space, x)} · {x.startedOn ?? "Sin fecha"}
              </option>
            ))}
        </select>
      </Field>
      <Field label="Fecha real">
        <input type="date" value={day} onChange={e => setDay(e.target.value)} />
      </Field>
      <Field label="Minutos reales">
        <input type="number" min="1" value={minutes} onChange={e => setMinutes(e.target.value)} />
      </Field>
      <Field label="Notas">
        <textarea value={notes} onChange={e => setNotes(e.target.value)} />
      </Field>
      <details open={Object.keys(context).length > 0}>
        <summary>Contexto de esta sesión (opcional)</summary>
        <ContextFields
          space={space}
          activity={activity}
          value={context}
          onChange={setContext}
          allowRetired
        />
      </details>
      <p>Registra solo lo que ocurrió; no se heredarán minutos ni recurso desde la agenda.</p>
      <Button type="submit" variant="primary" disabled={busy}>
        Guardar sesión
      </Button>
    </form>
  );
}
