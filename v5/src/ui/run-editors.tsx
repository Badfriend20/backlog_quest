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
import {
  canUse,
  eligibility,
  historicalCompletionCounts,
  localDay,
  snapshotFor,
} from "../domain/compatibility";
import type { HistoricalCreditSource } from "../domain/compatibility";
import type { NewRun, PastRun, ContextAdditions, correctRunDetails } from "../application/core";
import { id } from "../application/commands";
import { Button, Field } from "./primitives";
import { Check, ContextFields } from "./core-shared";
import { useRunRelations, RunAccessDraft, RunRelationFields } from "./run-relations";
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
  lockCredit = false,
}: {
  space: SpaceDocument;
  scope: Scope;
  value: Result;
  onChange: (v: Result) => void;
  lockCredit?: boolean;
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
          disabled={value.outcome === "abandoned" || lockCredit}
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
  pastOnly = false,
}: {
  space: SpaceDocument;
  activity: Activity;
  busy: boolean;
  initialContext?: Context;
  pastOnly?: boolean;
  onSave: (
    v: NewRun,
    mode: "active" | "planned" | "closed",
    past?: PastRun,
    additions?: ContextAdditions
  ) => void;
}) {
  const [mode, setMode] = useState<"active" | "planned" | "closed">(pastOnly ? "closed" : "active"),
    [scope, setScope] = useState<Scope>({ kind: "activity" }),
    [context, setContext] = useState<Context>(initialContext ?? {}),
    [label, setLabel] = useState(""),
    [notes, setNotes] = useState(""),
    [progress, setProgress] = useState<Progress>(),
    [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [result, setResult] = useState<Result>({ outcome: "finished", credit: "activity" }),
    [source, setSource] = useState<HistoricalCreditSource | "new" | "">("");
  const counts = historicalCompletionCounts(activity, scope);
  const hasHistorical = counts.activity > 0 || counts.part > 0;
  const historicalCredit =
    mode === "closed" && result.outcome !== "abandoned" && source && source !== "new"
      ? source
      : undefined;
  const chooseSource =
    mode === "closed" && result.outcome !== "abandoned" && (hasHistorical || !!historicalCredit);
  const selectedAvailable =
    !historicalCredit ||
    (((historicalCredit !== "activity" && historicalCredit !== "both") || counts.activity > 0) &&
      ((historicalCredit !== "part" && historicalCredit !== "both") || counts.part > 0));
  const historicalReady = selectedAvailable && (!chooseSource || !!source);
  const relations = useRunRelations(space, activity);
  const gate = eligibility(relations.space, relations.activity, context, scope);
  if (relations.access)
    return (
      <RunAccessDraft
        relations={relations}
        busy={busy}
        onSelect={accessId => setContext(c => ({ ...c, accessId }))}
      />
    );

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        if (!historicalReady) return;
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
          mode === "closed"
            ? {
                result,
                ...(end ? { closedOn: end } : {}),
                ...(historicalCredit ? { historicalCredit } : {}),
              }
            : undefined,
          relations.additions
        );
      }}
    >
      {!pastOnly && (
        <Field label="Qué quieres hacer">
          <select
            value={mode}
            onChange={e => {
              setMode(e.target.value as typeof mode);
              setSource("");
            }}
          >
            <option value="active">Empezar ahora</option>
            <option value="planned">Preparar para después</option>
            <option value="closed">Registrar algo que ya ocurrió</option>
          </select>
        </Field>
      )}
      <Field label="Ámbito">
        <select
          value={scope.kind === "activity" ? "@all" : scope.partId}
          onChange={e => {
            const v = e.target.value;
            setScope(v === "@all" ? { kind: "activity" } : { kind: "part", partId: v });
            setSource("");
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
      {mode === "closed" && (
        <>
          {chooseSource && (
            <>
              <Field label="Terminación anterior">
                <select
                  value={source}
                  onChange={e => {
                    const next = e.target.value as typeof source;
                    setSource(next);
                    setResult(r => ({
                      ...r,
                      credit:
                        next === "activity" || next === "both"
                          ? "activity"
                          : next === "part"
                            ? "part"
                            : scope.kind === "part"
                              ? "part"
                              : "activity",
                    }));
                  }}
                >
                  <option value="">Elige una opción</option>
                  {counts.activity > 0 && (
                    <option value="activity">
                      Usar existente · {lower(termsFor(space).activity)} ({counts.activity})
                    </option>
                  )}
                  {counts.part > 0 && (
                    <option value="part">Usar existente · parte ({counts.part})</option>
                  )}
                  {counts.activity > 0 && counts.part > 0 && (
                    <option value="both">Usar ambas · misma ejecución</option>
                  )}
                  <option value="new">No estaba registrada</option>
                </select>
              </Field>
              <small>
                Si ya estaba contabilizada, utiliza su terminación existente para no duplicarla.
              </small>
              {!selectedAvailable && (
                <p role="status">
                  La terminación seleccionada ya no está disponible. Elige otra opción.
                </p>
              )}
            </>
          )}
          <ResultFields
            space={space}
            scope={scope}
            value={result}
            lockCredit={!!historicalCredit}
            onChange={r => {
              setResult(r);
              if (r.outcome === "abandoned") setSource("");
            }}
          />
        </>
      )}
      <Field label={`Nombre de ${lower(termsFor(space).execution)} (opcional)`}>
        <input value={label} onChange={e => setLabel(e.target.value)} />
      </Field>
      <details open={!pastOnly && activity.accesses.length > 0}>
        <summary>Contexto opcional</summary>
        <RunRelationFields
          relations={relations}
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
        disabled={busy || !historicalReady || (mode === "active" && !canUse(gate))}
      >
        {mode === "active"
          ? "Iniciar"
          : mode === "planned"
            ? "Guardar plan"
            : pastOnly
              ? `Agregar ${lower(termsFor(space).execution)} anterior`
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
  onSave: (
    c: Context,
    mode: "correct" | "change",
    continuity: boolean,
    day?: string,
    additions?: ContextAdditions
  ) => void;
}) {
  const [context, setContext] = useState(run.context),
    [mode, setMode] = useState<"correct" | "change">(
      run.state === "closed" || run.state === "planned" ? "correct" : "change"
    ),
    [continuity, setContinuity] = useState(false),
    [day, setDay] = useState(localDay());
  const relations = useRunRelations(space, activity);
  const gate = eligibility(relations.space, relations.activity, context, run.scope);
  if (relations.access)
    return (
      <RunAccessDraft
        relations={relations}
        busy={busy}
        onSelect={accessId => setContext(c => ({ ...c, accessId }))}
      />
    );

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSave(context, mode, continuity, day || undefined, relations.additions);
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
      <RunRelationFields
        relations={relations}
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
export function RunDetailsEditor({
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
  onSave: (v: Parameters<typeof correctRunDetails>[3]) => void;
}) {
  const [label, setLabel] = useState(run.label ?? "");
  const [start, setStart] = useState(run.startedOn ?? "");
  const [scope, setScope] = useState<Scope>(run.scope);
  const [result, setResult] = useState(run.result);
  const [confirmed, setConfirmed] = useState(false);
  const changed = JSON.stringify(scope) !== JSON.stringify(run.scope);
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSave({ label, startedOn: start || undefined, scope, result, confirmed });
      }}
    >
      <Field label="Nombre de ejecución">
        <input value={label} onChange={e => setLabel(e.target.value)} />
      </Field>
      {run.state !== "planned" && (
        <Field label="Fecha de inicio conocida">
          <input type="date" value={start} onChange={e => setStart(e.target.value)} />
        </Field>
      )}
      <Field label="Ámbito corregido">
        <select
          value={scope.kind === "activity" ? "@all" : scope.partId}
          onChange={e => {
            const v = e.target.value;
            setScope(v === "@all" ? { kind: "activity" } : { kind: "part", partId: v });
            setConfirmed(false);
            if (result && v === "@all" && result.credit === "part")
              setResult({ ...result, credit: "none" });
          }}
        >
          <option value="@all">Alcance completo</option>
          {activity.parts
            .filter(
              p =>
                !p.retired ||
                run.state === "closed" ||
                (run.scope.kind === "part" && run.scope.partId === p.id)
            )
            .map(p => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
        </select>
      </Field>
      {changed && run.state !== "planned" && (
        <>
          <p>
            Corrige el ámbito de la misma ejecución y su crédito; no registra un nuevo uso. Si
            cambiaste realmente de contenido, crea otra ejecución.
          </p>
          {result && (
            <ResultFields space={space} scope={scope} value={result} onChange={setResult} />
          )}
          <Check
            label="Confirmo la corrección del ámbito"
            checked={confirmed}
            onChange={setConfirmed}
          />
        </>
      )}
      <Button
        type="submit"
        variant="primary"
        disabled={busy || (changed && run.state !== "planned" && !confirmed)}
      >
        Guardar datos de ejecución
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
