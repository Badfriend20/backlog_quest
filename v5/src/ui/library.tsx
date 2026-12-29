import { useViewState } from "./view-state";
import { termsFor } from "./labels";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Filter, Priority, SavedView, SpaceDocument } from "../domain/model";
import { libraryResults } from "../domain/library";
import {
  archiveActivities,
  activityCopySummary,
  bulkPriority,
  duplicateActivities,
  saveLibraryView,
  deleteLibraryView,
} from "../application/core";
import { addIntent } from "../application/planning";
import { changeActivityPriority, id } from "../application/commands";
import { ActivityCard } from "./activity-card";
import { Button, Empty, Field } from "./primitives";
import { Check, priorityKeys, priorityName } from "./core-shared";
import type { StageProps } from "./core-shared";
const size = 36;
export function Library({
  space,
  busy,
  commit,
  onCreate,
  onOpen,
  activityLabel,
  collection,
  searchRequest = 0,
}: {
  space: SpaceDocument;
  onCreate: () => void;
  onOpen: (id: string) => void;
  activityLabel: string;
  collection: string;
  searchRequest?: number;
} & StageProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchRequest) {
      searchRef.current?.focus();
      searchRef.current?.select();
    }
  }, [searchRequest]);
  const [f, setF] = useViewState<Filter>(space.space.id, "library-filter", {});
  const [sort, setSort] = useViewState<SavedView["sort"]>(space.space.id, "library-sort", "title");
  const [view, setView] = useViewState<"grid" | "list">(space.space.id, "library-display", "grid");
  const [advanced, setAdvanced] = useViewState(space.space.id, "library-advanced", false),
    [selecting, setSelecting] = useState(false),
    [selected, setSelected] = useState<string[]>([]),
    [page, setPage] = useViewState(space.space.id, "library-page", 0),
    [viewName, setViewName] = useState("");
  const results = useMemo(() => libraryResults(space, f, sort), [space, f, sort]),
    pages = Math.max(1, Math.ceil(results.length / size)),
    current = Math.min(page, pages - 1);
  const patch = (p: Partial<Filter>) => {
    setF(old => ({ ...old, ...p }));
    setPage(0);
    setSelected([]);
  };
  const selectedIds = selected.filter(i => results.some(a => a.id === i));
  const selection = (id: string, checked: boolean) =>
    setSelected(old => (checked ? [...new Set([...old, id])] : old.filter(x => x !== id)));
  const save = async (fn: Parameters<StageProps["commit"]>[0], text: string) => {
    if (await commit(fn, text)) setSelected([]);
  };
  return (
    <>
      <h1>{collection}</h1>
      <div className="toolbar">
        <Field label="Buscar">
          <input
            type="search"
            ref={searchRef}
            placeholder="Título, etiqueta o nota"
            value={f.query ?? ""}
            onChange={e => patch({ query: e.target.value })}
          />
        </Field>
        <Button variant="primary" onClick={onCreate} disabled={busy}>
          + {activityLabel}
        </Button>
        <div className="segmented">
          <Button
            aria-label="Vista de cuadrícula"
            aria-pressed={view === "grid"}
            variant={view === "grid" ? "primary" : "secondary"}
            onClick={() => setView("grid")}
          >
            ▦
          </Button>
          <Button
            aria-label="Vista de lista"
            aria-pressed={view === "list"}
            variant={view === "list" ? "primary" : "secondary"}
            onClick={() => setView("list")}
          >
            ☰
          </Button>
        </div>
      </div>
      <div className="result-row">
        <strong>{results.length} resultados</strong>
        <div className="actions">
          <Button aria-expanded={advanced} onClick={() => setAdvanced(x => !x)}>
            Filtros
          </Button>
          <Button
            aria-pressed={selecting}
            onClick={() => {
              setSelecting(x => !x);
              setSelected([]);
            }}
          >
            Seleccionar
          </Button>
        </div>
      </div>
      <div className="actions">
        {(space.settings.hidePrivateByDefault ?? true) && (
          <Check
            label="Privados"
            checked={!!f.includePrivate}
            onChange={v => patch({ includePrivate: v })}
          />
        )}
        <Check
          label="Archivados"
          checked={!!f.includeArchived}
          onChange={v => patch({ includeArchived: v })}
        />
      </div>
      {advanced && (
        <section className="panel">
          <div className="fields">
            <Field label="Orden">
              <select
                value={sort}
                onChange={e => {
                  setSort(e.target.value as SavedView["sort"]);
                  setPage(0);
                }}
              >
                <option value="title">Título</option>
                <option value="priority">Prioridad</option>
                <option value="recent">Actividad reciente</option>
                <option value="date">Fecha conocida (reciente primero)</option>
                <option value="manual">Orden de lista</option>
                <option value="pending-title">Pendientes primero</option>
              </select>
            </Field>
            <Field label="Prioridad">
              <select
                value={f.priority ?? ""}
                onChange={e =>
                  patch({ priority: (e.target.value || undefined) as Priority | undefined })
                }
              >
                <option value="">Todas</option>
                {priorityKeys.map(p => (
                  <option key={p} value={p}>
                    {priorityName(space, p)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Estado">
              <select
                value={f.state ?? ""}
                onChange={e => patch({ state: (e.target.value || undefined) as Filter["state"] })}
              >
                <option value="">Todos</option>
                {Object.entries({
                  pending: termsFor(space).statusPending,
                  planned: "Planificada",
                  active: termsFor(space).statusActive,
                  paused: termsFor(space).statusPaused,
                  closed: "Cerrada",
                  credited: "Con terminación",
                }).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Etiqueta">
              <select
                value={f.tag ?? ""}
                onChange={e => patch({ tag: e.target.value || undefined })}
              >
                <option value="">Todas</option>
                {[...new Set(space.activities.flatMap(a => a.tags ?? []))].sort().map(t => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            {(
              [
                ["platformId", termsFor(space).platform, space.catalogs.platforms],
                ["resourceId", termsFor(space).resource, space.catalogs.resources],
                ["environmentId", termsFor(space).environment, space.catalogs.environments],
              ] as const
            ).map(([key, label, items]) => (
              <Field key={key} label={label}>
                <select
                  value={f[key] ?? ""}
                  onChange={e => patch({ [key]: e.target.value || undefined })}
                >
                  <option value="">Todos</option>
                  {items.map(x => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </Field>
            ))}
            <Field label={`Buscar ${termsFor(space).part.toLocaleLowerCase("es")}`}>
              <input
                value={f.partQuery ?? ""}
                onChange={e => patch({ partQuery: e.target.value || undefined })}
              />
            </Field>
            <Field label="Disponibilidad">
              <select
                value={f.availability ?? ""}
                onChange={e =>
                  patch({ availability: (e.target.value || undefined) as Filter["availability"] })
                }
              >
                <option value="">Toda</option>
                <option value="ready">Disponible</option>
                <option value="future">Futura</option>
                <option value="blocked">Bloqueada</option>
                <option value="unknown">Por confirmar</option>
              </select>
            </Field>
            <Field label="Intención de lista">
              <select
                value={f.intent ?? ""}
                onChange={e => patch({ intent: (e.target.value || undefined) as Filter["intent"] })}
              >
                <option value="">Todas</option>
                <option value="next">Próxima</option>
                <option value="repeat">Repetir</option>
                <option value="later">Después</option>
                <option value="wishlist">Deseada</option>
                <option value="undecided">Sin decidir</option>
              </select>
            </Field>
            <Field
              label="Contexto previsto o abierto"
              hint="Elegibilidad del contexto registrado; no simula combinaciones nuevas."
            >
              <select
                value={f.eligibility ?? ""}
                onChange={e =>
                  patch({ eligibility: (e.target.value || undefined) as Filter["eligibility"] })
                }
              >
                <option value="">Todos</option>
                <option value="ready">Listo</option>
                <option value="blocked">Bloqueado</option>
                <option value="unknown">Por resolver</option>
              </select>
            </Field>
            <Field label="Actividad registrada desde">
              <input
                type="date"
                value={f.dateFrom ?? ""}
                onChange={e => patch({ dateFrom: e.target.value || undefined })}
              />
            </Field>
            <Field label="Actividad registrada hasta">
              <input
                type="date"
                value={f.dateTo ?? ""}
                onChange={e => patch({ dateTo: e.target.value || undefined })}
              />
            </Field>
            <Check
              label="Solo favoritos"
              checked={!!f.favoriteOnly}
              onChange={v => patch({ favoriteOnly: v })}
            />
          </div>
          <Button
            onClick={() => {
              setF({});
              setPage(0);
              setSelected([]);
            }}
          >
            Limpiar filtros
          </Button>
          <Field label="Vistas guardadas">
            <select
              value=""
              onChange={e => {
                const v = space.settings.savedViews?.find(x => x.id === e.target.value);
                if (v) {
                  setF(v.filters);
                  setSort(v.sort ?? "title");
                  setSelected([]);
                  setPage(0);
                }
              }}
            >
              <option value="">Cargar vista…</option>
              {space.settings.savedViews
                ?.filter(x => x.area === "library")
                .map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
            </select>
          </Field>
          {space.settings.savedViews
            ?.filter(x => x.area === "library")
            .map(v => (
              <div className="result-row" key={v.id}>
                <span>{v.name}</span>
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() => void commit(w => deleteLibraryView(w, v.id))}
                >
                  Eliminar vista
                </Button>
              </div>
            ))}
          <Field label="Nombre de la vista">
            <input
              value={viewName}
              onChange={e => setViewName(e.target.value)}
              placeholder="Escribe un nombre para guardar"
            />
          </Field>
          <Button
            disabled={busy}
            onClick={() => {
              if (!viewName.trim()) return;
              const filters = Object.fromEntries(
                Object.entries(f).filter(([, v]) => v !== undefined && v !== "")
              ) as Filter;
              void commit(w =>
                saveLibraryView(w, {
                  id: id(),
                  name: viewName.trim(),
                  area: "library",
                  filters,
                  sort,
                })
              ).then(ok => {
                if (ok) setViewName("");
              });
            }}
          >
            Guardar filtros
          </Button>
        </section>
      )}
      {selecting && (
        <section className="panel">
          <strong>{selectedIds.length} seleccionadas</strong>
          <Button onClick={() => setSelected(results.map(a => a.id))}>
            Seleccionar los {results.length} resultados
          </Button>
          <Button onClick={() => setSelected([])}>Limpiar selección</Button>
          <Field label="Asignar prioridad al grupo">
            <select
              value=""
              disabled={!selectedIds.length || busy}
              onChange={e => {
                if (e.target.value)
                  void save(
                    w => bulkPriority(w, selectedIds, e.target.value as Priority),
                    "Prioridades actualizadas."
                  );
              }}
            >
              <option value="">Elegir prioridad…</option>
              {priorityKeys.map(p => (
                <option key={p} value={p}>
                  {priorityName(space, p)}
                </option>
              ))}
            </select>
          </Field>
          <div className="actions">
            {space.settings.capabilities.includes("planning") && (
              <Button
                disabled={!selectedIds.length || busy}
                onClick={() => {
                  const ids = results
                    .filter(
                      a =>
                        selectedIds.includes(a.id) &&
                        !a.archived &&
                        !space.planning.queue.some(q => q.activityId === a.id)
                    )
                    .map(a => a.id);
                  if (
                    ids.length &&
                    window.confirm(
                      `Agregar ${ids.length} nuevas intenciones; las demás quedan sin cambios.`
                    )
                  )
                    void save(w => addIntent(w, ids), "Intenciones añadidas a Lista.");
                }}
              >
                Agregar selección a Lista
              </Button>
            )}
            <Button
              disabled={!selectedIds.length || busy}
              onClick={() => {
                if (
                  window.confirm(
                    activityCopySummary(results.filter(a => selectedIds.includes(a.id)))
                  )
                )
                  void save(
                    w => duplicateActivities(w, selectedIds),
                    "Copias independientes creadas."
                  );
              }}
            >
              Duplicar
            </Button>
            <Button
              disabled={!selectedIds.length || busy}
              onClick={() => {
                if (
                  window.confirm(
                    "¿Archivar la selección? Las ejecuciones y dependencias se conservan."
                  )
                )
                  void save(w => archiveActivities(w, selectedIds, true), "Selección archivada.");
              }}
            >
              Archivar
            </Button>
            <Button
              disabled={!selectedIds.length || busy}
              onClick={() =>
                void save(w => archiveActivities(w, selectedIds, false), "Selección restaurada.")
              }
            >
              Restaurar
            </Button>
          </div>
        </section>
      )}
      {results.length ? (
        <>
          <div className={`library library--${view}`}>
            {results.slice(current * size, (current + 1) * size).map(a => (
              <ActivityCard
                repetitionLabel={termsFor(space).repetitions.toLocaleLowerCase("es")}
                key={a.id}
                activity={a}
                priorityLabel={p => priorityName(space, p)}
                busy={busy}
                onPriority={p => void commit(w => changeActivityPriority(w, a.id, p))}
                onOpen={() => onOpen(a.id)}
                selection={
                  selecting
                    ? { checked: selectedIds.includes(a.id), onChange: v => selection(a.id, v) }
                    : undefined
                }
              />
            ))}
          </div>
          {pages > 1 && (
            <div className="pagination">
              <Button disabled={current === 0} onClick={() => setPage(current - 1)}>
                Anterior
              </Button>
              <span>
                Página {current + 1} de {pages}
              </span>
              <Button disabled={current === pages - 1} onClick={() => setPage(current + 1)}>
                Siguiente
              </Button>
            </div>
          )}
        </>
      ) : (
        <Empty
          title={
            f.query || Object.keys(f).length ? "Sin resultados" : `Sin registros en «${collection}»`
          }
          description={
            f.query
              ? "Prueba con otro término."
              : "Agrega un título. Los demás datos son opcionales."
          }
          action={
            !f.query && (
              <Button variant="primary" onClick={onCreate}>
                Agregar {activityLabel.toLocaleLowerCase()}
              </Button>
            )
          }
        />
      )}
    </>
  );
}
