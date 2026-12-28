import { termsFor, lower, runStatus } from "./labels";
import { useState } from "react";
import type {
  Activity,
  SpaceDocument,
  Part,
  Access,
  Session,
  Field as CustomField,
  Execution,
} from "../domain/model";
import { id } from "../application/commands";
import {
  archiveActivities,
  changeRunContext,
  closeRun,
  createRun,
  deleteAccess,
  deleteActivity,
  deletePart,
  duplicateActivities,
  editActivity,
  pauseRun,
  removePlan,
  removeSession,
  resumeRun,
  saveAccess,
  saveAccessPreset,
  saveActivityPreset,
  saveCustomField,
  saveGoal,
  savePart,
  saveSession,
  updateRunProgress,
} from "../application/core";
import {
  completionCount,
  partCompletionCount,
  eligibility,
  canUse,
  snapshotFor,
} from "../domain/compatibility";
import { Button, Dialog, Field } from "./primitives";
import { Check, priorityName } from "./core-shared";
import type { StageProps } from "./core-shared";
import {
  AccessCaption,
  AccessEditor,
  FieldEditor,
  MetadataEditor,
  PartEditor,
} from "./detail-editors";
import {
  CloseRunEditor,
  NewRunEditor,
  RunCard,
  RunContextEditor,
  RunProgressEditor,
  SessionEditor,
} from "./run-editors";
type Screen =
  | "summary"
  | "metadata"
  | "access"
  | "part"
  | "newRun"
  | "run"
  | "context"
  | "result"
  | "progress"
  | "session"
  | "field"
  | "extra"
  | "preset";
export function ActivityDetail({
  space,
  activity: a,
  busy,
  error,
  commit,
  onClose,
  initialRun,
}: {
  space: SpaceDocument;
  activity: Activity;
  onClose: () => void;
  initialRun?: string;
} & StageProps) {
  const [screen, setScreen] = useState<Screen>(initialRun ? "run" : "summary"),
    [runId, setRunId] = useState(initialRun ?? ""),
    [part, setPart] = useState<Part>(),
    [access, setAccess] = useState<Access>(),
    [session, setSession] = useState<Session>(),
    [field, setField] = useState<CustomField>(),
    [goal, setGoal] = useState(""),
    [presetAccess, setPresetAccess] = useState<Access>(),
    [presetName, setPresetName] = useState("");
  const v = termsFor(space);
  const run = a.executions.find(x => x.id === runId),
    contextCaption =
      run?.state === "planned" ? snapshotFor(space, a, run.scope, run.context) : run?.snapshot,
    caps = space.settings.capabilities,
    has = (cap: (typeof caps)[number], count = 0) => caps.includes(cap) || count > 0;
  const save = async (
    fn: Parameters<StageProps["commit"]>[0],
    text: string,
    next: Screen = "summary"
  ) => {
    if (await commit(fn, text)) setScreen(next);
  };
  const showRun = (x: Execution) => {
    setRunId(x.id);
    setScreen("run");
  };
  const openPart = (p?: Part) => {
    setPart(p ?? { id: id(), title: "" });
    setScreen("part");
  };
  const openAccess = (x?: Access) => {
    setAccess(x ?? { id: id(), availability: "unknown" });
    setScreen("access");
  };
  const openField = (x?: CustomField) => {
    setField(x ?? { id: id(), type: "text", label: "", value: "" });
    setScreen("field");
  };
  const openSession = (x?: Session) => {
    setSession(x);
    setScreen("session");
  };
  const heading = {
    summary: a.title,
    metadata: `Editar ${lower(v.activity)}`,
    access: `Editar ${lower(v.access)}`,
    part: `Editar ${lower(v.part)}`,
    newRun: `Nueva ${lower(v.execution)}`,
    run: v.execution,
    context: `Contexto · ${v.execution}`,
    result: "Resultado",
    progress: `Progreso · ${v.execution}`,
    session: "Sesión real",
    field: "Campo personalizado",
    extra: "Objetivos y campos",
    preset: "Guardar como plantilla",
  }[screen];
  const runScreen = screen === "context" || screen === "result" || screen === "progress";
  const back = () => setScreen(runScreen ? "run" : "summary");
  const deleteConfirm = async () => {
    if (
      window.confirm(
        `¿Eliminar "${a.title}" junto con ${a.executions.length} ejecuciones, ${a.sessions.length} sesiones y sus vínculos? Se puede recuperar la revisión anterior.`
      )
    ) {
      if (await commit(w => deleteActivity(w, a.id, true), "Actividad eliminada.")) onClose();
    }
  };
  return (
    <Dialog
      title={heading}
      busy={busy}
      dirty={!["summary", "run", "extra"].includes(screen)}
      onClose={onClose}
    >
      {screen !== "summary" && (
        <Button
          variant="quiet"
          onClick={() => {
            if (
              ["run", "extra"].includes(screen) ||
              window.confirm("¿Volver sin guardar este borrador?")
            )
              back();
          }}
        >
          ← Volver al detalle
        </Button>
      )}
      {error}
      {screen === "summary" && (
        <>
          <div className="detail-hero">
            {a.cover && /^https?:\/\//i.test(a.cover) && (
              <img
                src={a.cover}
                alt=""
                referrerPolicy="no-referrer"
                onError={e => (e.currentTarget.hidden = true)}
              />
            )}
            <div>
              <p>
                {a.kind ?? v.activity} · {priorityName(space, a.priority)}
                {a.archived ? " · Archivada" : ""}
                {a.private ? " · Privada" : ""}
              </p>
              <strong>
                {completionCount(a)} {completionCount(a) === 1 ? "terminación" : "terminaciones"} ·{" "}
                {Math.max(0, completionCount(a) - 1)}{" "}
                {lower(completionCount(a) === 2 ? v.repetition : v.repetitions)}
              </strong>
              {a.notes && <p>{a.notes}</p>}
              {a.tags?.length ? (
                <div className="actions">
                  {a.tags.map(t => (
                    <span className="pill" key={t}>
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <div className="actions">
            <Button variant="primary" onClick={() => setScreen("newRun")}>
              + {v.execution}
            </Button>
            <Button onClick={() => setScreen("metadata")}>Editar {lower(v.activity)}</Button>
          </div>
          <section className="detail-section">
            <div className="result-row">
              <h2>{v.executions}</h2>
            </div>
            {a.executions.length ? (
              a.executions.map(x => (
                <RunCard key={x.id} run={x} space={space} activity={a} onEdit={() => showRun(x)} />
              ))
            ) : (
              <p>
                Aún no hay {lower(v.executions)}. Puedes registrar una real o preparar una futura.
              </p>
            )}
          </section>
          {has("accesses", a.accesses.length) && (
            <section className="detail-section">
              <div className="result-row">
                <h2>{v.accesses}</h2>
                <Button onClick={() => openAccess()}>+ {v.access}</Button>
              </div>
              {a.accesses.map(x => (
                <div className="inset" key={x.id}>
                  <AccessCaption space={space} access={x} />
                  <div className="actions">
                    <Button onClick={() => openAccess(x)}>Editar</Button>
                    <Button
                      onClick={() =>
                        void save(
                          w => saveAccess(w, a.id, { ...x, retired: !x.retired }),
                          x.retired ? "Acceso restaurado." : "Acceso retirado."
                        )
                      }
                    >
                      {x.retired ? "Restaurar" : "Retirar"}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => {
                        if (
                          window.confirm(
                            "¿Eliminar el acceso? Se limpian referencias futuras; se conservan los hechos históricos."
                          )
                        )
                          void save(w => deleteAccess(w, a.id, x.id), "Acceso eliminado.");
                      }}
                    >
                      Eliminar
                    </Button>
                  </div>
                  <Button
                    variant="quiet"
                    onClick={() => {
                      setPresetAccess(x);
                      setPresetName(x.label ?? v.access);
                      setScreen("preset");
                    }}
                  >
                    Guardar como plantilla
                  </Button>
                </div>
              ))}
              {space.settings.presets?.accesses?.length ? (
                <Field label={`Usar plantilla de ${lower(v.access)}`}>
                  <select
                    value=""
                    onChange={e => {
                      const p = space.settings.presets?.accesses?.find(
                        x => x.id === e.target.value
                      );
                      if (p) openAccess({ ...p.access, id: id() });
                    }}
                  >
                    <option value="">Elegir plantilla…</option>
                    {space.settings.presets.accesses.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : null}
              {!a.accesses.length && (
                <p>Opcional: vincula dónde o cómo tienes acceso a esta actividad.</p>
              )}
            </section>
          )}
          {has("parts", a.parts.length) && (
            <section className="detail-section">
              <div className="result-row">
                <h2>{v.parts}</h2>
                <Button onClick={() => openPart()}>+ {v.part}</Button>
              </div>
              {a.parts.map(p => (
                <div className="inset" key={p.id}>
                  <strong>{p.title}</strong>
                  <small>
                    {p.kind ?? v.part} · {partCompletionCount(a, p.id)} terminaciones
                    {p.retired ? " · Retirada" : ""}
                  </small>
                  <div className="actions">
                    <Button onClick={() => openPart(p)}>Editar</Button>
                    <Button
                      onClick={() =>
                        void save(
                          w => savePart(w, a.id, { ...p, retired: !p.retired }),
                          "Parte actualizada."
                        )
                      }
                    >
                      {p.retired ? "Restaurar" : "Retirar"}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => {
                        if (
                          window.confirm(
                            "¿Eliminar la parte? Las ejecuciones pasadas conservarán su snapshot."
                          )
                        )
                          void save(w => deletePart(w, a.id, p.id), "Parte eliminada.");
                      }}
                    >
                      Eliminar
                    </Button>
                  </div>
                </div>
              ))}
              {!a.parts.length && <p>Solo crea partes reales, como un DLC, capítulo o módulo.</p>}
            </section>
          )}
          {has("sessions", a.sessions.length) && (
            <section className="detail-section">
              <div className="result-row">
                <h2>Sesiones reales</h2>
                <Button onClick={() => openSession()}>+ Sesión</Button>
              </div>
              {a.sessions.map(x => (
                <div className="inset" key={x.id}>
                  <strong>{x.on ?? "Sin fecha"}</strong>
                  <small>
                    {x.minutes !== undefined ? x.minutes + " min" : "Duración no registrada"}{" "}
                    {x.snapshot?.resourceName ?? ""}
                  </small>
                  {x.notes && <p>{x.notes}</p>}
                  <div className="actions">
                    <Button onClick={() => openSession(x)}>Editar</Button>
                    <Button
                      variant="danger"
                      onClick={() => {
                        if (window.confirm("¿Eliminar el registro de sesión?"))
                          void save(w => removeSession(w, a.id, x.id), "Sesión eliminada.");
                      }}
                    >
                      Eliminar
                    </Button>
                  </div>
                </div>
              ))}
            </section>
          )}
          {(has("goals", a.goals?.length) || has("customFields", a.customFields?.length)) && (
            <Button onClick={() => setScreen("extra")}>Objetivos y campos personalizados</Button>
          )}
          <details>
            <summary>Administrar {lower(v.activity)}</summary>
            <div className="fields">
              <p>
                Archivo y duplicación no cambian ejecuciones pasadas. Las dependencias entrantes y
                la lista se conservan al archivar.
              </p>
              <Button
                disabled={busy}
                onClick={() => {
                  if (
                    a.archived ||
                    window.confirm(
                      `¿Archivar? Hay ${a.executions.filter(x => x.state !== "closed").length} ejecuciones abiertas. No se cerrarán.`
                    )
                  )
                    void save(
                      w => archiveActivities(w, [a.id], !a.archived),
                      a.archived ? "Actividad restaurada." : "Actividad archivada."
                    );
                }}
              >
                {a.archived ? `Restaurar ${lower(v.activity)}` : `Archivar ${lower(v.activity)}`}
              </Button>
              <Button
                disabled={busy}
                onClick={() =>
                  void save(
                    w => duplicateActivities(w, [a.id]),
                    "Actividad duplicada sin historial."
                  )
                }
              >
                Duplicar sin historial
              </Button>
              <Button
                disabled={busy}
                onClick={() => {
                  setPresetAccess(undefined);
                  setPresetName(a.title);
                  setScreen("preset");
                }}
              >
                Guardar como plantilla
              </Button>
              <Button variant="danger" disabled={busy} onClick={() => void deleteConfirm()}>
                Eliminar {lower(v.activity)}
              </Button>
            </div>
          </details>
        </>
      )}
      {screen === "preset" && (
        <form
          onSubmit={e => {
            e.preventDefault();
            const name = presetName.trim();
            if (!name) return;
            if (presetAccess) {
              const { id: unused, retired: unusedRetired, ...AccessTemplate } = presetAccess;
              void unused;
              void unusedRetired;
              void save(
                w => saveAccessPreset(w, { id: id(), name, access: AccessTemplate }),
                "Plantilla de acceso guardada."
              );
            } else {
              void save(
                w =>
                  saveActivityPreset(w, {
                    id: id(),
                    name,
                    priority: a.priority,
                    ...(a.kind ? { kind: a.kind } : {}),
                    ...(a.notes ? { notes: a.notes } : {}),
                    ...(a.tags ? { tags: a.tags } : {}),
                    parts: a.parts
                      .filter(x => !x.retired)
                      .map(x => ({
                        title: x.title,
                        ...(x.kind ? { kind: x.kind } : {}),
                        ...(x.notes ? { notes: x.notes } : {}),
                      })),
                  }),
                "Plantilla guardada sin historial."
              );
            }
          }}
        >
          <p>
            {presetAccess
              ? "Se reutilizan los datos del acceso, no sus ejecuciones."
              : "Se reutilizan los datos y partes, no sus hechos ni planificación."}
          </p>
          <Field label="Nombre de la plantilla">
            <input required value={presetName} onChange={e => setPresetName(e.target.value)} />
          </Field>
          <Button type="submit" variant="primary" disabled={busy || !presetName.trim()}>
            Guardar plantilla
          </Button>
        </form>
      )}
      {screen === "metadata" && (
        <MetadataEditor
          space={space}
          activity={a}
          busy={busy}
          onSave={patch => void save(w => editActivity(w, a.id, patch), "Actividad actualizada.")}
        />
      )}
      {screen === "access" && access && (
        <AccessEditor
          space={space}
          access={access}
          busy={busy}
          onSave={(x, add) =>
            void save(w => saveAccess(w, a.id, x, add), "Acceso y relaciones guardados.")
          }
        />
      )}
      {screen === "part" && part && (
        <PartEditor
          space={space}
          part={part}
          busy={busy}
          onSave={p => void save(w => savePart(w, a.id, p), "Parte guardada.")}
        />
      )}
      {screen === "newRun" && (
        <NewRunEditor
          space={space}
          activity={a}
          busy={busy}
          onSave={(d, mode, past) =>
            void save(w => createRun(w, a.id, d, mode, past), "Ejecución guardada.")
          }
        />
      )}
      {screen === "run" && run && (
        <>
          <div className="inset">
            <strong>{runStatus(space, run)}</strong>
            <p>
              {run.label ??
                (run.scope.kind === "activity"
                  ? "Actividad completa"
                  : (run.snapshot?.partTitle ??
                    a.parts.find(p => run.scope.kind === "part" && p.id === run.scope.partId)
                      ?.title ??
                    "Parte"))}
            </p>
            <p>
              {run.state === "planned" ? "Previsto: " : ""}
              {[
                contextCaption?.accessLabel ?? contextCaption?.platformName,
                contextCaption?.resourceName,
                contextCaption?.environmentName,
              ]
                .filter(Boolean)
                .join(" · ") || "Sin contexto registrado"}
            </p>
            {run.notes && <p>{run.notes}</p>}
            {run.result && (
              <p>
                Crédito:{" "}
                {run.result.credit === "activity"
                  ? "Actividad completa"
                  : run.result.credit === "part"
                    ? "Parte"
                    : "Sin crédito"}
              </p>
            )}
            {run.progress?.checkpoint && <p>{run.progress.checkpoint}</p>}
            {run.progress?.measure && (
              <p>
                {run.progress.measure.current ?? "—"} / {run.progress.measure.target ?? "—"}{" "}
                {run.progress.measure.unit}
              </p>
            )}
          </div>
          {(run.state === "planned" || run.state === "paused") && (
            <>
              <p role="status">{eligibility(space, a, run.context, run.scope).reason}</p>
              <Button
                variant="primary"
                disabled={busy || !canUse(eligibility(space, a, run.context, run.scope))}
                onClick={() =>
                  void save(w => resumeRun(w, a.id, run.id), "Ejecución en curso.", "run")
                }
              >
                {run.state === "planned" ? "Iniciar plan" : "Continuar"}
              </Button>
            </>
          )}
          {run.state === "active" && (
            <Button
              onClick={() => void save(w => pauseRun(w, a.id, run.id), "Ejecución pausada.", "run")}
            >
              Pausar
            </Button>
          )}
          <Button onClick={() => setScreen("context")}>
            {run.state === "closed" ? "Corregir contexto" : "Cambiar o corregir contexto"}
          </Button>
          <Button onClick={() => setScreen("progress")}>Editar progreso y notas</Button>
          {run.state !== "planned" && (
            <Button variant="primary" onClick={() => setScreen("result")}>
              {run.state === "closed" ? "Corregir resultado" : `Cerrar ${lower(v.execution)}`}
            </Button>
          )}
          {run.state === "planned" && (
            <Button
              variant="danger"
              onClick={() => {
                if (window.confirm("¿Quitar el plan sin registrar ningún uso?"))
                  void save(w => removePlan(w, a.id, run.id), "Plan eliminado.");
              }}
            >
              Quitar plan
            </Button>
          )}
          {run.previousContexts.length > 0 && (
            <section className="detail-section">
              <h2>Contextos anteriores</h2>
              {run.previousContexts.map((x, i) => (
                <div className="inset" key={i}>
                  <p>
                    {[
                      x.snapshot.accessLabel ?? x.snapshot.platformName,
                      x.snapshot.resourceName,
                      x.snapshot.environmentName,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Sin contexto"}
                  </p>
                  <small>
                    {x.startedOn ?? "Sin fecha"} → {x.endedOn ?? "Sin fecha"}
                  </small>
                </div>
              ))}
            </section>
          )}
        </>
      )}
      {screen === "context" && run && (
        <RunContextEditor
          busy={busy}
          space={space}
          activity={a}
          run={run}
          onSave={(c, m, b, d) =>
            void save(
              w => changeRunContext(w, a.id, run.id, c, m, b, d),
              "Contexto actualizado.",
              "run"
            )
          }
        />
      )}
      {screen === "progress" && run && (
        <RunProgressEditor
          busy={busy}
          run={run}
          onSave={(p, n) =>
            void save(w => updateRunProgress(w, a.id, run.id, p, n), "Progreso guardado.", "run")
          }
        />
      )}
      {screen === "result" && run && (
        <CloseRunEditor
          space={space}
          busy={busy}
          run={run}
          onSave={(r, d) =>
            void save(w => closeRun(w, a.id, run.id, r, d), "Resultado guardado.", "run")
          }
        />
      )}
      {screen === "session" && (
        <SessionEditor
          busy={busy}
          activity={a}
          space={space}
          session={session}
          onSave={s => void save(w => saveSession(w, a.id, s), "Sesión guardada.")}
        />
      )}
      {screen === "extra" && (
        <>
          {has("goals", a.goals?.length) && (
            <section className="detail-section">
              <h2>Checklist</h2>
              {a.goals?.map(x => (
                <div className="result-row" key={x.id}>
                  <Check
                    label={x.title}
                    checked={x.done}
                    disabled={busy}
                    onChange={done =>
                      void save(
                        w => saveGoal(w, a.id, { ...x, done }, x.id),
                        "Objetivo actualizado.",
                        "extra"
                      )
                    }
                  />
                  <Button
                    variant="danger"
                    onClick={() =>
                      void save(w => saveGoal(w, a.id, null, x.id), "Objetivo eliminado.", "extra")
                    }
                  >
                    Quitar
                  </Button>
                </div>
              ))}
              <Field label="Nuevo objetivo">
                <input value={goal} onChange={e => setGoal(e.target.value)} />
              </Field>
              <Button
                disabled={busy}
                onClick={() => {
                  if (goal.trim()) {
                    const g = { id: id(), title: goal.trim(), done: false };
                    void save(w => saveGoal(w, a.id, g, g.id), "Objetivo agregado.", "extra");
                    setGoal("");
                  }
                }}
              >
                Agregar objetivo
              </Button>
            </section>
          )}
          {has("customFields", a.customFields?.length) && (
            <section className="detail-section">
              <h2>Campos personalizados</h2>
              {a.customFields?.map(x => (
                <div className="inset" key={x.id}>
                  <strong>{x.label}</strong>
                  <p>{String(x.value)}</p>
                  <div className="actions">
                    <Button onClick={() => openField(x)}>Editar</Button>
                    <Button
                      variant="danger"
                      onClick={() =>
                        void save(
                          w => saveCustomField(w, a.id, null, x.id),
                          "Campo eliminado.",
                          "extra"
                        )
                      }
                    >
                      Quitar
                    </Button>
                  </div>
                </div>
              ))}
              <Button onClick={() => openField()}>+ Campo</Button>
            </section>
          )}
        </>
      )}
      {screen === "field" && field && (
        <FieldEditor
          busy={busy}
          field={field}
          onSave={x =>
            void save(w => saveCustomField(w, a.id, x, x.id), "Campo guardado.", "extra")
          }
        />
      )}
    </Dialog>
  );
}
