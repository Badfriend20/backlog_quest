import { useViewState } from "./view-state";
import { useMemo, useState } from "react";
import type {
  Activity,
  Assignment,
  Context,
  Priority,
  QueueEntry,
  SpaceDocument,
} from "../domain/model";
import { localDay } from "../domain/compatibility";
import { assignmentLabel, recommendations, reviewQueue } from "../domain/planning";
import type { Candidate, QueueReview } from "../domain/planning";
import {
  addIntent,
  deferIntent,
  assignIntents,
  assignmentPreview,
  moveIntents,
  moveQueue,
  quickMovePosition,
  removalImpact,
  removeIntents,
  setPin,
  updateIntent,
} from "../application/planning";
import type { QuickMove } from "../application/planning";
import { changeActivityPriority } from "../application/commands";
import { bulkPriority } from "../application/core";
import { Button, Dialog, Empty, Field } from "./primitives";
import {
  AxisSelect,
  ContextFields,
  Check,
  priorityKeys,
  priorityName,
  setAxis,
} from "./core-shared";
import type { StageProps } from "./core-shared";
import { termsFor, lower } from "./labels";

export const intentName = (s: SpaceDocument, intent: QueueEntry["intent"]) =>
  ({
    next: termsFor(s).statusPending,
    repeat: termsFor(s).statusRepeating,
    later: termsFor(s).statusSecondary,
    wishlist: "Deseado",
    undecided: "Sin decidir",
  })[intent];
const intents = ["next", "repeat", "later", "wishlist", "undecided"] as const;
export function InlinePriority({
  space,
  a,
  busy,
  commit,
}: { space: SpaceDocument; a: Activity } & StageProps) {
  return (
    <Field label="Prioridad">
      <select
        aria-label={`Prioridad de ${a.title}`}
        value={a.priority}
        disabled={busy}
        onChange={e =>
          void commit(
            w => changeActivityPriority(w, a.id, e.target.value as Priority),
            "Prioridad actualizada."
          )
        }
      >
        {priorityKeys.map(p => (
          <option key={p} value={p}>
            {priorityName(space, p)}
          </option>
        ))}
      </select>
    </Field>
  );
}
const quickMoves: { move: QuickMove; label: string }[] = [
  { move: "up", label: "Subir" },
  { move: "down", label: "Bajar" },
  { move: "middle", label: "Mitad" },
  { move: "twoThirds", label: "Dos tercios" },
  { move: "end", label: "Final" },
];
function QuickMoves({
  space,
  activity,
  busy,
  commit,
}: { space: SpaceDocument; activity: Activity } & StageProps) {
  return (
    <div className="actions">
      {quickMoves.map(({ move, label }) => {
        const position = quickMovePosition(space, activity.id, move);
        return (
          <Button
            key={move}
            aria-label={label + " " + activity.title}
            disabled={busy || position === undefined}
            onClick={() => {
              if (position !== undefined)
                void commit(w => moveIntents(w, [activity.id], position), "Posición actualizada.");
            }}
          >
            {label}
          </Button>
        );
      })}
    </div>
  );
}
export function SuggestedCard({
  space,
  c,
  onOpen,
  onStart,
  onDefer,
  ...props
}: {
  space: SpaceDocument;
  c: Candidate;
  onOpen: () => void;
  onStart: () => void;
  onDefer?: () => void;
} & StageProps) {
  return (
    <article className="panel queue-card">
      <strong>{c.activity.title}</strong>
      <p>{assignmentLabel(space, c.activity, c.context)}</p>
      <InlinePriority space={space} a={c.activity} {...props} />
      <details>
        <summary>Por qué se sugiere</summary>
        <ul>
          {c.reasons.map((r, i) => (
            <li key={i}>
              {r
                .replace(
                  /Prioridad de actividad: (critical|high|normal|low)/,
                  (_, p: Priority) => "Prioridad de actividad: " + priorityName(space, p)
                )
                .replace(
                  /Prioridad de uso: (critical|high|normal|low)/,
                  (_, p: Priority) => "Prioridad de uso: " + priorityName(space, p)
                )}
            </li>
          ))}
        </ul>
      </details>
      <details>
        <summary>Mover en Lista</summary>
        <p>Solo cambia el orden manual; la recomendación se vuelve a calcular.</p>
        <QuickMoves space={space} activity={c.activity} {...props} />
      </details>
      <div className="actions">
        <Button variant="primary" disabled={props.busy} onClick={onStart}>
          Preparar {lower(termsFor(space).execution)}
        </Button>
        <Button onClick={onOpen}>Ver detalle</Button>
        {onDefer && (
          <Button disabled={props.busy} onClick={onDefer}>
            Aplazar
          </Button>
        )}
      </div>
    </article>
  );
}
function AssignmentDialog({
  space,
  ids,
  busy,
  error,
  commit,
  onClose,
}: { space: SpaceDocument; ids: string[]; onClose: () => void } & StageProps) {
  const activity = ids.length === 1 ? space.activities.find(a => a.id === ids[0]) : undefined;
  const initial = activity
    ? space.planning.queue.find(q => q.activityId === activity.id)?.assignment
    : undefined;
  const [mode, setMode] = useState<Assignment["mode"]>(initial?.mode ?? "auto");
  const [context, setContext] = useState<Context>(initial?.context ?? {});
  const [allow, setAllow] = useState(false);
  const assignment: Assignment = { mode, ...(Object.keys(context).length ? { context } : {}) };
  const fixedValid = mode === "auto" || Object.values(context).some(v => typeof v === "string");
  const preview = fixedValid ? assignmentPreview(space, ids, assignment) : [];
  const count = preview.filter(x => x.compatible).length;
  const single = ids.length === 1;
  return (
    <Dialog
      title={single ? "Asignación futura" : `Asignar contexto · ${ids.length} entradas`}
      dirty
      busy={busy}
      onClose={onClose}
    >
      <form
        onSubmit={async e => {
          e.preventDefault();
          if (
            await commit(
              w => assignIntents(w, ids, assignment, single && allow),
              "Asignación futura actualizada."
            )
          )
            onClose();
        }}
      >
        <Field label="Modo">
          <select
            value={mode}
            onChange={e => {
              setMode(e.target.value as Assignment["mode"]);
              setAllow(false);
            }}
          >
            <option value="auto">Automática</option>
            <option value="fixed">Fija</option>
          </select>
        </Field>
        <p>
          {mode === "auto"
            ? "Estas selecciones orientan las sugerencias; no restringen las alternativas."
            : "Solo se sugerirán combinaciones que respeten los ejes elegidos."}
        </p>
        {activity ? (
          <ContextFields
            space={space}
            activity={activity}
            value={context}
            onChange={v => {
              setContext(v);
              setAllow(false);
            }}
          />
        ) : (
          <>
            <AxisSelect
              label={termsFor(space).resource}
              value={context.resourceId}
              items={space.catalogs.resources}
              unknown="Sin preferencia"
              onChange={v => setContext(x => setAxis(x, "resourceId", v))}
            />
            <AxisSelect
              label={termsFor(space).environment}
              value={context.environmentId}
              items={space.catalogs.environments}
              unknown="Sin preferencia"
              onChange={v => setContext(x => setAxis(x, "environmentId", v))}
            />
          </>
        )}
        <Button
          type="button"
          onClick={() => {
            setMode("auto");
            setContext({});
            setAllow(false);
          }}
        >
          Quitar selección y usar automática
        </Button>
        {!fixedValid ? (
          <p role="status">Selecciona al menos un acceso, recurso o entorno concreto.</p>
        ) : (
          <div className="inset">
            <strong>
              {count} de {ids.length} compatibles
            </strong>
            {preview.filter(r => !r.compatible).length > 0 && (
              <details>
                <summary>Ver entradas que requieren revisión</summary>
                {preview
                  .filter(r => !r.compatible)
                  .map(r => (
                    <p key={r.activityId}>
                      {r.title}: {r.reason}
                    </p>
                  ))}
              </details>
            )}
            {!single && count !== ids.length && (
              <p>Se conservarán sin cambios las entradas incompatibles.</p>
            )}
            {single && !count && (
              <Check
                label="Guardar como preferencia pendiente de revisión"
                checked={allow}
                onChange={setAllow}
              />
            )}
          </div>
        )}
        {error}
        <Button
          variant="primary"
          type="submit"
          disabled={busy || !fixedValid || (!count && !(single && allow))}
        >
          Guardar asignación
        </Button>
      </form>
    </Dialog>
  );
}
export function QueuePage({
  space,
  onOpen,
  onStart,
  onLibrary,
  ...props
}: {
  space: SpaceDocument;
  onOpen: (id: string) => void;
  onStart: (id: string, c: Context) => void;
  onLibrary: () => void;
} & StageProps) {
  const { busy, commit, error } = props;
  const [mode, setMode] = useViewState<"manual" | "suggested" | "review">(
      space.space.id,
      "queue-mode",
      "manual"
    ),
    [query, setQuery] = useViewState(space.space.id, "queue-query", ""),
    [priority, setPriority] = useViewState<Priority | "">(space.space.id, "queue-priority", ""),
    [resource, setResource] = useViewState(space.space.id, "queue-resource", ""),
    [intent, setIntent] = useViewState<QueueEntry["intent"] | "">(
      space.space.id,
      "queue-intent",
      ""
    ),
    [order, setOrder] = useViewState(space.space.id, "queue-order", "manual"),
    [priv, setPriv] = useViewState(space.space.id, "queue-private", false),
    [selected, setSelected] = useState<string[]>([]),
    [assign, setAssign] = useState<string[]>([]),
    [moving, setMoving] = useState<string[]>([]),
    [position, setPosition] = useState("1"),
    [moveError, setMoveError] = useState(""),
    [adding, setAdding] = useState(false),
    [addIds, setAddIds] = useState<string[]>([]),
    [bulk, setBulk] = useState<Priority>("normal"),
    [defer, setDefer] = useState<string>(),
    [date, setDate] = useState("");
  const [page, setPage] = useViewState(space.space.id, "queue-page", 0);
  const reviews = useMemo(() => reviewQueue(space, localDay(), priv), [space, priv]);
  const suggestions = useMemo(
    () => recommendations(space, localDay(), priv, reviews),
    [space, priv, reviews]
  );
  const visible = reviews.filter(
    r =>
      (!query || r.activity.title.toLocaleLowerCase().includes(query.toLocaleLowerCase())) &&
      (!priority || r.activity.priority === priority) &&
      (!intent || r.entry.intent === intent) &&
      (!resource ||
        (resource === "@none"
          ? r.entry.assignment?.context?.resourceId == null
          : r.entry.assignment?.context?.resourceId === resource))
  );
  const results = [...visible].sort((a, b) =>
    mode === "review" && order === "title"
      ? a.activity.title.localeCompare(b.activity.title, "es")
      : mode === "review" && order === "priority"
        ? priorityKeys.indexOf(a.activity.priority) - priorityKeys.indexOf(b.activity.priority)
        : mode === "review" && order === "resource"
          ? assignmentLabel(space, a.activity, a.entry.assignment?.context).localeCompare(
              assignmentLabel(space, b.activity, b.entry.assignment?.context),
              "es"
            )
          : a.position - b.position
  );
  const pages = Math.max(1, Math.ceil(results.length / 36)),
    currentPage = Math.min(page, pages - 1);
  const ids = selected.filter(x => results.some(r => r.activity.id === x));
  const selection = (aid: string, val: boolean) =>
    setSelected(x => (val ? [...new Set([...x, aid])] : x.filter(i => i !== aid)));
  const clearSelection = () => {
    setSelected([]);
    setPage(0);
  };
  const remove = async (ids: string[]) => {
    const pins = removalImpact(space, ids);
    if (
      window.confirm(
        `Quitar ${ids.length} entradas de Lista sin borrar actividades ni recorridos?${pins ? ` Se compactarán ${pins} puestos fijos afectados.` : ""}`
      )
    ) {
      if (await commit(w => removeIntents(w, ids, true), "Intenciones retiradas de Lista."))
        clearSelection();
    }
  };
  const showMove = (ids: string[], initial = 1) => {
    setMoving(ids);
    setPosition(String(initial));
    setMoveError("");
  };
  const movePreview = () => {
    try {
      return { rows: moveQueue(space, moving, Number(position)), error: "" };
    } catch (e) {
      return { rows: [], error: e instanceof Error ? e.message : "Posición inválida." };
    }
  };
  const preview = moving.length ? movePreview() : undefined;
  const listRow = (r: QueueReview) => {
    const a = r.activity,
      q = r.entry;
    return (
      <article
        className="panel queue-card"
        key={a.id}
        data-queue-move-id={q.pinned ? undefined : a.id}
      >
        <div className="result-row">
          <strong>
            {r.position}. {a.title}
          </strong>
          {mode === "manual" && !q.pinned && (
            <Button
              className="queue-drag"
              disabled={busy}
              aria-label={"Arrastrar " + a.title}
              title={
                space.settings.showTooltips === false
                  ? undefined
                  : "Arrastra sobre otro puesto libre o usa las flechas arriba y abajo"
              }
              onPointerDown={e => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerUp={e => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                e.currentTarget.releasePointerCapture(e.pointerId);
                const id = document
                  .elementFromPoint(e.clientX, e.clientY)
                  ?.closest<HTMLElement>("[data-queue-move-id]")?.dataset.queueMoveId;
                const target =
                  space.planning.queue.findIndex(x => x.activityId === id && !x.pinned) + 1;
                if (target && id !== a.id)
                  void commit(w => moveIntents(w, [a.id], target), "Posición actualizada.");
              }}
              onKeyDown={e => {
                if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                e.preventDefault();
                const target = quickMovePosition(space, a.id, e.key === "ArrowUp" ? "up" : "down");
                if (target !== undefined)
                  void commit(w => moveIntents(w, [a.id], target), "Posición actualizada.");
              }}
            >
              ↕
            </Button>
          )}
          {mode === "review" && (
            <Check
              label={`Seleccionar ${a.title}`}
              checked={ids.includes(a.id)}
              onChange={v => selection(a.id, v)}
            />
          )}
        </div>
        <small>
          {q.pinned ? "Puesto fijo · " : ""}
          {intentName(space, q.intent)}
          {q.deferredUntil ? " · " + q.deferredUntil : ""}
        </small>
        <InlinePriority space={space} a={a} {...props} />
        <Button onClick={() => setAssign([a.id])}>
          {q.assignment?.mode === "fixed" ? "Fija" : "Automática"} ·{" "}
          {assignmentLabel(space, a, q.assignment?.context)}
        </Button>
        {r.reason && <small className="muted">{r.reason}</small>}
        <details>
          <summary>Organizar</summary>
          <QuickMoves space={space} activity={a} {...props} />
          <Field label="Intención">
            <select
              aria-label={`Intención de ${a.title}`}
              value={q.intent}
              disabled={busy}
              onChange={e =>
                void commit(
                  w => updateIntent(w, a.id, { intent: e.target.value as QueueEntry["intent"] }),
                  "Intención actualizada."
                )
              }
            >
              {intents.map(i => (
                <option key={i} value={i}>
                  {intentName(space, i)}
                </option>
              ))}
            </select>
          </Field>
          <div className="actions">
            <Button
              disabled={busy}
              onClick={() =>
                void commit(
                  w => setPin(w, a.id, !q.pinned),
                  q.pinned ? "Puesto liberado." : "Puesto fijo."
                )
              }
            >
              {q.pinned ? "Liberar puesto" : "Fijar puesto"}
            </Button>
            <Button disabled={busy || q.pinned} onClick={() => showMove([a.id], r.position)}>
              Mover a posición
            </Button>
            <Button
              disabled={busy}
              onClick={() => {
                setDefer(a.id);
                setDate(q.deferredUntil ?? "");
              }}
            >
              Aplazar
            </Button>
            <Button variant="danger" disabled={busy} onClick={() => void remove([a.id])}>
              Quitar de Lista
            </Button>
          </div>
        </details>
        <Button onClick={() => onOpen(a.id)}>Ver detalle</Button>
      </article>
    );
  };
  const available = space.activities.filter(
    a =>
      !a.archived &&
      (!a.private || priv || space.settings.hidePrivateByDefault === false) &&
      !space.planning.queue.some(q => q.activityId === a.id)
  );
  return (
    <>
      <h1>Lista</h1>
      <div className="toolbar">
        <Button
          variant="primary"
          onClick={() => {
            setAdding(true);
            setAddIds([]);
          }}
        >
          + Agregar a Lista
        </Button>
      </div>
      <div className="segmented">
        {(
          [
            ["manual", "Manual"],
            ["suggested", "Sugerida"],
            ["review", "Revisión"],
          ] as const
        ).map(([m, label]) => (
          <Button
            key={m}
            variant={mode === m ? "primary" : "secondary"}
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              clearSelection();
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {mode !== "suggested" && (
        <section className="panel">
          <Field label="Buscar en Lista">
            <input
              value={query}
              type="search"
              onChange={e => {
                setQuery(e.target.value);
                clearSelection();
              }}
            />
          </Field>
          <details open={mode === "review" ? true : undefined}>
            <summary>Filtrar y ordenar</summary>
            <div className="fields">
              <Field label="Filtrar prioridad">
                <select
                  value={priority}
                  onChange={e => {
                    setPriority(e.target.value as Priority | "");
                    clearSelection();
                  }}
                >
                  <option value="">Todas</option>
                  {priorityKeys.map(p => (
                    <option key={p} value={p}>
                      {priorityName(space, p)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Asignación de recurso">
                <select
                  value={resource}
                  onChange={e => {
                    setResource(e.target.value);
                    clearSelection();
                  }}
                >
                  <option value="">Todas</option>
                  <option value="@none">Sin recurso asignado</option>
                  {space.catalogs.resources.map(r => (
                    <option value={r.id} key={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Filtrar intención">
                <select
                  value={intent}
                  onChange={e => {
                    setIntent(e.target.value as QueueEntry["intent"] | "");
                    clearSelection();
                  }}
                >
                  <option value="">Todas</option>
                  {intents.map(i => (
                    <option key={i} value={i}>
                      {intentName(space, i)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Orden de revisión">
                <select
                  value={order}
                  onChange={e => {
                    setOrder(e.target.value);
                    clearSelection();
                  }}
                >
                  <option value="manual">Posición manual</option>
                  <option value="title">Título</option>
                  <option value="priority">Prioridad</option>
                  <option value="resource">Contexto</option>
                </select>
              </Field>
            </div>
          </details>
          <div className="result-row">
            <strong>{results.length} entradas</strong>
            <Check
              label="Incluir privadas"
              checked={priv}
              onChange={v => {
                setPriv(v);
                clearSelection();
              }}
            />
          </div>
        </section>
      )}
      {mode === "review" && (
        <section className="panel">
          <strong>{ids.length} seleccionadas</strong>
          <div className="actions">
            <Button onClick={() => setSelected(results.map(r => r.activity.id))}>
              Seleccionar las {results.length} filtradas
            </Button>
            <Button onClick={clearSelection}>Limpiar selección</Button>
          </div>
          <Field label="Prioridad en lote">
            <select value={bulk} onChange={e => setBulk(e.target.value as Priority)}>
              {priorityKeys.map(p => (
                <option key={p} value={p}>
                  {priorityName(space, p)}
                </option>
              ))}
            </select>
          </Field>
          <div className="actions">
            <Button
              disabled={!ids.length || busy}
              onClick={() => {
                if (window.confirm(`Cambiar prioridad de ${ids.length} actividades?`))
                  void commit(w => bulkPriority(w, ids, bulk), "Prioridades actualizadas.");
              }}
            >
              Aplicar prioridad
            </Button>
            <Button disabled={!ids.length || busy} onClick={() => setAssign(ids)}>
              Asignar contexto
            </Button>
            <Button disabled={!ids.length || busy} onClick={() => showMove(ids)}>
              Mover grupo
            </Button>
            <Button
              disabled={!ids.length || busy}
              variant="danger"
              onClick={() => void remove(ids)}
            >
              Quitar selección
            </Button>
          </div>
        </section>
      )}
      {mode === "suggested" ? (
        <>
          <p>La sugerencia no modifica el orden manual. Solo aparecen opciones elegibles.</p>
          {suggestions.length ? (
            suggestions.map(c => (
              <SuggestedCard
                key={c.activity.id}
                space={space}
                c={c}
                onOpen={() => onOpen(c.activity.id)}
                onStart={() => onStart(c.activity.id, c.context)}
                onDefer={() => {
                  setDefer(c.activity.id);
                  setDate("");
                }}
                {...props}
              />
            ))
          ) : (
            <Empty
              title="No hay sugerencias listas"
              description="Revisa intenciones, relaciones, disponibilidad o recorridos abiertos en Manual."
            />
          )}
        </>
      ) : results.length ? (
        <>
          {" "}
          {results.slice(currentPage * 36, (currentPage + 1) * 36).map(listRow)}{" "}
          {pages > 1 && (
            <div className="pagination">
              <Button disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>
                Anterior
              </Button>
              <span>
                Página {currentPage + 1} de {pages}
              </span>
              <Button disabled={currentPage === pages - 1} onClick={() => setPage(currentPage + 1)}>
                Siguiente
              </Button>
            </div>
          )}
        </>
      ) : (
        <Empty
          title="No hay entradas"
          description="Agrega actividades existentes a Lista sin crear un recorrido."
          action={<Button onClick={onLibrary}>Abrir {lower(termsFor(space).collection)}</Button>}
        />
      )}
      {assign.length > 0 && (
        <AssignmentDialog
          key={assign.join(",")}
          space={space}
          ids={assign}
          onClose={() => setAssign([])}
          {...props}
        />
      )}
      {moving.length > 0 && (
        <Dialog title="Mover a posición exacta" busy={busy} dirty onClose={() => setMoving([])}>
          <Field label="Posición final">
            <input
              type="number"
              min={1}
              max={space.planning.queue.length}
              value={position}
              onChange={e => {
                setPosition(e.target.value);
                setMoveError("");
              }}
            />
          </Field>
          <p>
            {moving.filter(i => space.planning.queue.find(q => q.activityId === i)?.pinned).length}{" "}
            entradas fijas permanecerán en sus puestos.
          </p>
          {preview?.error ? (
            <p role="status">{preview.error}</p>
          ) : (
            <p>
              {
                preview?.rows.filter((q, i) => space.planning.queue[i]?.activityId !== q.activityId)
                  .length
              }{" "}
              posiciones cambiarán. Los puestos fijos se mantienen.
            </p>
          )}
          {moveError && <p role="alert">{moveError}</p>}
          {error}
          <Button
            variant="primary"
            disabled={busy || !!preview?.error}
            onClick={async () => {
              if (
                await commit(
                  w => moveIntents(w, moving, Number(position)),
                  "Orden manual actualizado."
                )
              )
                setMoving([]);
              else setMoveError("No se pudo mover; revisa el error.");
            }}
          >
            Confirmar movimiento
          </Button>
        </Dialog>
      )}
      {adding && (
        <Dialog title="Agregar a Lista" busy={busy} onClose={() => setAdding(false)}>
          {available.length ? (
            available.map(a => (
              <Check
                key={a.id}
                label={a.title}
                checked={addIds.includes(a.id)}
                onChange={v => setAddIds(x => (v ? [...x, a.id] : x.filter(i => i !== a.id)))}
              />
            ))
          ) : (
            <p>No hay actividades sin entrada. Puedes crear una desde la colección.</p>
          )}
          {error}
          <Button
            variant="primary"
            disabled={busy || !addIds.length}
            onClick={async () => {
              if (await commit(w => addIntent(w, addIds), "Intenciones añadidas a Lista."))
                setAdding(false);
            }}
          >
            Agregar {addIds.length} a Lista
          </Button>
        </Dialog>
      )}
      {defer && (
        <Dialog title="Aplazar intención" busy={busy} dirty onClose={() => setDefer(undefined)}>
          <Field label="Hasta (opcional)">
            <input
              type="date"
              min={localDay()}
              value={date}
              onChange={e => setDate(e.target.value)}
            />
          </Field>
          <p>
            El recorrido y su historial no se alteran. La intención pasa a la posición configurada,
            respetando los puestos fijos.
          </p>
          {error}
          <Button
            variant="primary"
            disabled={busy}
            onClick={async () => {
              if (
                await commit(w => deferIntent(w, defer, date || undefined), "Intención aplazada.")
              )
                setDefer(undefined);
            }}
          >
            Confirmar aplazamiento
          </Button>
        </Dialog>
      )}
    </>
  );
}
