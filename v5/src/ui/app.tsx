import { useEffect, useMemo, useState } from "react";
import type { Capability, Priority, Appearance } from "../domain/model";
import { activeSpace } from "../application/workspace";
import type { Workspace, WorkspaceContent } from "../application/workspace";
import {
  addSpace,
  applyImport,
  archiveSpace,
  changeActivityPriority,
  copySpace,
  createActivity,
  exportSpace,
  newSpace,
  previewImport,
  profileNames,
  renameSpace,
  setAppearance,
  setCapabilities,
  switchSpace,
} from "../application/commands";
import type { ImportPreview } from "../application/commands";
import { IndexedDbRepository } from "../persistence/indexed-db";
import { downloadJson, readJsonFile } from "../platform/files";
import { setupUpdates } from "../platform/updates";
import demo from "../../../docs/transformation/contract/examples/02-gaming.json";
import { validateDocument } from "../domain/validate";
import { Button, Dialog, Empty, Field } from "./primitives";
import { labels, priorities } from "./labels";
import { ActivityCard } from "./activity-card";
import { NameEditor, SpaceEditor, CopyEditor, ImportEditor } from "./editors";

const message = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error inesperado.");
type Page = "home" | "library" | "settings";
type Commit = (fn: (w: Workspace) => WorkspaceContent, success?: string) => Promise<boolean>;
type Modal = "space" | "activity" | "import" | "copy" | "rename" | "detail" | null;
const repo = new IndexedDbRepository();
const rpc =
  typeof BroadcastChannel === "undefined"
    ? null
    : new BroadcastChannel("backlog-quest-v6-revisions");

export function App() {
  const [w, setW] = useState<Workspace | null>(null);
  const [loadError, setLoadError] = useState("");
  const [recovery, setRecovery] = useState<{ snapshot: Workspace; revision: number } | null>(null);
  const [page, setPage] = useState<Page>("home");
  const [modal, setModal] = useState<Modal>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const [updateStatus, setUpdateStatus] = useState("");
  const [updates] = useState(() => setupUpdates(setUpdateStatus));
  const [selected, setSelected] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [undo, setUndo] = useState<Workspace | null>(null);
  const [restoreConfirm, setRestoreConfirm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");
  const [includePrivate, setIncludePrivate] = useState(false);
  const [includeArchived, setIncludeArchived] = useState(false);
  const space = w ? activeSpace(w) : undefined;

  async function reload() {
    setRefreshing(true);
    try {
      setW(await repo.load());
      setLoadError("");
      setStale(false);
      setUndo(await repo.recovery());
      setRecovery(null);
    } catch (e) {
      setLoadError(message(e));
      try {
        const [snapshot, revision] = await Promise.all([repo.recovery(), repo.recoveryRevision()]);
        if (snapshot) setRecovery({ snapshot, revision });
      } catch {
        /* no valid backup */
      }
    } finally {
      setRefreshing(false);
    }
  }
  useEffect(() => {
    void reload();
    const listener = () => setStale(true);
    rpc?.addEventListener("message", listener);
    return () => rpc?.removeEventListener("message", listener);
  }, []);
  const commit: Commit = async (fn, success = "Cambios guardados.") => {
    if (!w || busy) return false;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const next = await repo.commit(w.revision, fn(w));
      setW(next);
      setUndo(w);
      setFeedback(success);
      rpc?.postMessage(next.revision);
      return true;
    } catch (e) {
      setError(message(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  async function restore(revision: number) {
    setBusy(true);
    setError("");
    try {
      const next = await repo.restore(revision);
      setW(next);
      setLoadError("");
      setRecovery(null);
      setStale(false);
      setUndo(await repo.recovery());
      setFeedback("Se recuperó el respaldo anterior.");
      rpc?.postMessage(next.revision);
      setRestoreConfirm(false);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function open(next: Modal, id = "") {
    setError("");
    setSelected(id);
    setModal(next);
  }
  function close() {
    setError("");
    setModal(null);
    setPreview(null);
  }
  const privateDefault = space?.settings.hidePrivateByDefault ?? true;
  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return (space?.activities ?? [])
      .filter(
        a =>
          (includeArchived || !a.archived) &&
          (includePrivate || !privateDefault || !a.private) &&
          (!q ||
            [a.title, ...(a.tags ?? []), a.notes ?? ""].some(s =>
              s.toLocaleLowerCase().includes(q)
            ))
      )
      .sort((a, b) => a.title.localeCompare(b.title, "es"));
  }, [space, query, includePrivate, privateDefault, includeArchived]);
  const current = space?.settings.appearance;
  const theme = current?.theme ?? "midnight";
  const scale = current?.fontScale ?? 1;
  const activityLabel =
    space?.settings.vocabulary?.activity ??
    (space?.settings.profile === "gaming" ? "Juego" : "Actividad");
  const activitiesLabel =
    space?.settings.vocabulary?.activities ??
    (space?.settings.profile === "gaming" ? "Juegos" : "Actividades");
  const collection = space?.settings.vocabulary?.collection ?? "Biblioteca";
  const labelPriority = (p: Priority) =>
    space?.settings.priorityDisplay?.[p]?.label ?? priorities[p];
  const selectedSpace = w?.spaces.find(s => s.space.id === selected);
  const selectedActivity = space?.activities.find(a => a.id === selected);
  async function chooseFile(file?: File) {
    if (!w || !file) return;
    setError("");
    setPreview(null);
    try {
      const p = previewImport(await readJsonFile(file), w);
      setPreview(p);
      open("import");
    } catch (e) {
      setError(message(e));
    }
  }
  function download(all: boolean) {
    if (!w) return;
    try {
      downloadJson(
        exportSpace(w, all),
        `backlog-quest-v6-${all ? "espacios" : "espacio"}-${new Date().toISOString().slice(0, 10)}.json`
      );
      setFeedback("Respaldo preparado para descargar.");
    } catch (e) {
      setError(message(e));
    }
  }
  const nav = [
    { id: "home", icon: "⌂", label: "Inicio" },
    { id: "library", icon: "▦", label: collection },
    { id: "settings", icon: "⋯", label: "Más" },
  ] as const;
  if (loadError)
    return (
      <main className="startup">
        <h1>No se pudieron cargar tus datos</h1>
        <p role="alert">{loadError}</p>
        <p>No se reemplazará el almacenamiento automáticamente.</p>
        {error && <p role="alert">{error}</p>}
        <Button onClick={() => void reload()} disabled={refreshing}>
          Volver a intentar
        </Button>
        {recovery && (
          <>
            <p>Respaldo válido: {recovery.snapshot.spaces.length} espacios.</p>
            <Button
              onClick={() =>
                downloadJson(
                  recovery.snapshot.spaces.length
                    ? {
                        format: "backlog-quest-bundle",
                        schemaVersion: 6,
                        spaces: recovery.snapshot.spaces,
                      }
                    : recovery.snapshot,
                  "backlog-quest-recuperacion.json"
                )
              }
            >
              Descargar respaldo
            </Button>
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => {
                if (window.confirm("¿Recuperar la última revisión válida?"))
                  void restore(recovery.revision);
              }}
            >
              Recuperar respaldo
            </Button>
          </>
        )}
      </main>
    );
  if (!w)
    return (
      <main className="startup" role="status">
        Cargando Backlog Quest…
      </main>
    );
  const showError = error && (
    <p className="notice notice--error" role="alert">
      {error}
    </p>
  );
  return (
    <div
      className="app"
      data-theme={theme === "custom" ? "midnight" : theme}
      data-density={current?.density ?? "comfortable"}
      data-motion={current?.motion ?? "system"}
      style={{ "--font-scale": scale } as React.CSSProperties}
    >
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon" aria-hidden>
            ▦
          </span>
          <div>
            <strong>Backlog Quest</strong>
            <small>5.0.0-alpha.3</small>
          </div>
        </div>
        <Button variant="quiet" aria-label="Configuración" onClick={() => setPage("settings")}>
          ⋯
        </Button>
      </header>
      <nav className="nav" aria-label="Navegación principal">
        {nav.map(n => (
          <Button
            key={n.id}
            variant="quiet"
            className={page === n.id ? "nav-active" : ""}
            aria-current={page === n.id ? "page" : undefined}
            onClick={() => {
              setPage(n.id);
              setError("");
            }}
          >
            <span aria-hidden>{n.icon}</span>
            {n.label}
          </Button>
        ))}
      </nav>
      <main className="content">
        <div className="space-row">
          <Field label="Espacio">
            <select
              aria-label="Espacio activo"
              value={w.activeSpaceId ?? ""}
              disabled={busy || !w.spaces.some(s => !s.space.archived)}
              onChange={e => {
                const value = e.target.value;
                void commit(x => switchSpace(x, value), "Espacio cambiado.");
                setQuery("");
                setIncludePrivate(false);
                setIncludeArchived(false);
              }}
            >
              {!space && <option value="">Ninguno</option>}
              {w.spaces
                .filter(s => !s.space.archived)
                .map(s => (
                  <option value={s.space.id} key={s.space.id}>
                    {s.space.name}
                  </option>
                ))}
            </select>
          </Field>
          <Button onClick={() => open("space")} disabled={busy}>
            + Espacio
          </Button>
        </div>
        {stale && (
          <div className="notice" role="status">
            Otra pestaña guardó cambios.{" "}
            <Button onClick={() => void reload()} disabled={busy || refreshing}>
              Recargar datos
            </Button>
          </div>
        )}
        <div aria-live="polite" className="feedback">
          {feedback}
        </div>
        {!modal && showError}
        {page === "settings" ? (
          <>
            <h1>Configuración</h1>
            <section className="panel">
              <h2>Espacios</h2>
              {w.spaces.map(s => (
                <div className="space-item" key={s.space.id}>
                  <div>
                    <strong>{s.space.name}</strong>
                    <small>
                      {profileNames[s.settings.profile]} · {s.activities.length} actividades
                      {s.space.archived ? " · Archivado" : ""}
                    </small>
                  </div>
                  <div className="actions">
                    <Button onClick={() => open("rename", s.space.id)} disabled={busy}>
                      Renombrar
                    </Button>
                    <Button onClick={() => open("copy", s.space.id)} disabled={busy}>
                      Duplicar
                    </Button>
                    <Button
                      onClick={() => {
                        if (
                          s.space.archived ||
                          window.confirm("¿Archivar este espacio? Sus datos se conservan.")
                        )
                          void commit(
                            x => archiveSpace(x, s.space.id, !s.space.archived),
                            s.space.archived ? "Espacio restaurado." : "Espacio archivado."
                          );
                      }}
                      disabled={busy}
                    >
                      {s.space.archived ? "Restaurar" : "Archivar"}
                    </Button>
                  </div>
                </div>
              ))}
              <Button onClick={() => open("space")} variant="primary">
                Crear espacio
              </Button>
              <Button
                onClick={() => {
                  const d = validateDocument(demo);
                  if (d.format === "backlog-quest-space")
                    void commit(
                      x => addSpace(x, copySpace(d, "Demostración", "complete")),
                      "Demostración creada por separado."
                    );
                }}
                disabled={busy}
              >
                Crear demostración
              </Button>
            </section>
            {space && (
              <>
                <section className="panel">
                  <h2>Apariencia</h2>
                  <Field
                    label="Tema"
                    hint={
                      theme === "custom"
                        ? "Tema personalizado importado conservado; se muestra Midnight hasta habilitar edición segura de colores."
                        : undefined
                    }
                  >
                    <select
                      value={theme}
                      onChange={e =>
                        void commit(x =>
                          setAppearance(x, space.space.id, {
                            theme: e.target.value as Appearance["theme"],
                          })
                        )
                      }
                      disabled={busy}
                    >
                      {["midnight", "light", "system", "graphite", "forest", "custom"].map(t => (
                        <option key={t} value={t} disabled={t === "custom" && theme !== "custom"}>
                          {
                            (
                              {
                                midnight: "Midnight",
                                light: "Claro",
                                system: "Sistema",
                                graphite: "Grafito",
                                forest: "Bosque",
                                custom: "Personalizado",
                              } as Record<string, string>
                            )[t]
                          }
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Tamaño de texto">
                    <select
                      value={scale}
                      disabled={busy}
                      onChange={e =>
                        void commit(x =>
                          setAppearance(x, space.space.id, { fontScale: Number(e.target.value) })
                        )
                      }
                    >
                      {[...new Set([0.75, 1, 1.25, 1.5, 2, scale])]
                        .sort((a, b) => a - b)
                        .map(n => (
                          <option key={n} value={n}>
                            {Math.round(n * 100)}%
                          </option>
                        ))}
                    </select>
                  </Field>
                  <Field label="Densidad">
                    <select
                      value={current?.density ?? "comfortable"}
                      disabled={busy}
                      onChange={e =>
                        void commit(x =>
                          setAppearance(x, space.space.id, {
                            density: e.target.value as Appearance["density"],
                          })
                        )
                      }
                    >
                      <option value="comfortable">Cómoda</option>
                      <option value="compact">Compacta</option>
                    </select>
                  </Field>
                  <Field label="Movimiento">
                    <select
                      value={current?.motion ?? "system"}
                      disabled={busy}
                      onChange={e =>
                        void commit(x =>
                          setAppearance(x, space.space.id, {
                            motion: e.target.value as Appearance["motion"],
                          })
                        )
                      }
                    >
                      <option value="system">Sistema</option>
                      <option value="reduced">Reducido</option>
                    </select>
                  </Field>
                </section>
                <section className="panel">
                  <h2>Capacidades</h2>
                  <p>
                    Las preferencias se conservan aunque una capacidad esté desactivada. Las
                    funciones de edición de relaciones y planificación llegarán en los siguientes
                    bloques.
                  </p>
                  {(Object.keys(labels) as Capability[]).map(c => (
                    <label className="check" key={c}>
                      <input
                        type="checkbox"
                        checked={space.settings.capabilities.includes(c)}
                        disabled={busy}
                        onChange={e => {
                          const checked = e.target.checked;
                          void commit(x =>
                            setCapabilities(
                              x,
                              space.space.id,
                              checked
                                ? [...space.settings.capabilities, c]
                                : space.settings.capabilities.filter(v => v !== c)
                            )
                          );
                        }}
                      />
                      {labels[c]}
                    </label>
                  ))}
                </section>
              </>
            )}
            <section className="panel">
              <h2>Datos y respaldo</h2>
              <p>
                Los respaldos incluyen los datos privados, si existen. Solamente se admite JSON v6.
              </p>
              <div className="actions">
                <Button disabled={!space || busy} onClick={() => download(false)}>
                  Exportar espacio
                </Button>
                <Button disabled={!w.spaces.length || busy} onClick={() => download(true)}>
                  Exportar todo
                </Button>
              </div>
              <Field
                label="Importar respaldo v6"
                hint="Primero se valida y se muestra una vista previa."
              >
                <input
                  type="file"
                  accept=".json,application/json"
                  disabled={busy}
                  onChange={e => {
                    void chooseFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </Field>
              <Button disabled={!undo || busy} onClick={() => setRestoreConfirm(true)}>
                Recuperar revisión anterior
              </Button>
              {undo && (
                <small>
                  Revisión {undo.revision} · {undo.spaces.length} espacios
                </small>
              )}
            </section>
            <section className="panel">
              <h2>Aplicación</h2>
              <p role="status">{updateStatus || "Los datos permanecen en este navegador."}</p>
              <div className="actions">
                <Button onClick={() => void updates.check()}>Buscar actualización</Button>
                <Button
                  disabled={!updateStatus.startsWith("Hay una actualización") || busy}
                  onClick={() => {
                    if (window.confirm("¿Aplicar la actualización y recargar?"))
                      void updates.apply();
                  }}
                >
                  Aplicar actualización
                </Button>
              </div>
            </section>
          </>
        ) : !space ? (
          <Empty
            title="Tu primer espacio"
            description="Crea un espacio según lo que quieras organizar. Puedes tener videojuegos, lecturas y proyectos sin mezclarlos."
            action={
              <>
                <Button variant="primary" onClick={() => open("space")}>
                  Crear espacio
                </Button>
                <Button onClick={() => setPage("settings")}>Importar respaldo</Button>
              </>
            }
          />
        ) : page === "home" ? (
          <>
            <h1>Inicio</h1>
            <section className="panel">
              <h2>{space.space.name}</h2>
              <p>{profileNames[space.settings.profile]}</p>
              <div className="metrics">
                <div>
                  <strong>
                    {
                      space.activities.filter(a => !a.archived && (!a.private || !privateDefault))
                        .length
                    }
                  </strong>
                  <small>{activitiesLabel}</small>
                </div>
                <div>
                  <strong>{space.catalogs.resources.length}</strong>
                  <small>{space.settings.vocabulary?.resources ?? "Recursos"}</small>
                </div>
              </div>
              <Button variant="primary" onClick={() => setPage("library")}>
                Abrir {collection.toLocaleLowerCase()}
              </Button>
            </section>
          </>
        ) : (
          <>
            <h1>{collection}</h1>
            <div className="toolbar">
              <Field label="Buscar">
                <input
                  type="search"
                  placeholder="Título, etiqueta o nota"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
              </Field>
              <Button variant="primary" onClick={() => open("activity")} disabled={busy}>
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
              <strong>{visible.length} resultados</strong>
              <div className="actions">
                {privateDefault && (
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={includePrivate}
                      onChange={e => setIncludePrivate(e.target.checked)}
                    />
                    Privados
                  </label>
                )}
                <label className="check">
                  <input
                    type="checkbox"
                    checked={includeArchived}
                    onChange={e => setIncludeArchived(e.target.checked)}
                  />
                  Archivados
                </label>
              </div>
            </div>
            {visible.length ? (
              <div className={`library library--${view}`}>
                {visible.map(a => (
                  <ActivityCard
                    key={a.id}
                    activity={a}
                    priorityLabel={labelPriority}
                    onOpen={() => open("detail", a.id)}
                    onPriority={p => void commit(x => changeActivityPriority(x, a.id, p))}
                    busy={busy}
                  />
                ))}
              </div>
            ) : (
              <Empty
                title={query ? "Sin resultados" : "Tu biblioteca está vacía"}
                description={
                  query
                    ? "Prueba con otro término."
                    : "Agrega un título. Los demás datos son opcionales."
                }
                action={
                  !query && (
                    <Button variant="primary" onClick={() => open("activity")}>
                      Agregar {activityLabel.toLocaleLowerCase()}
                    </Button>
                  )
                }
              />
            )}
          </>
        )}
      </main>
      {modal === "space" && (
        <SpaceEditor
          spaces={w.spaces}
          busy={busy}
          error={showError}
          onClose={close}
          onSave={async (name, profile, caps, reuse) => {
            if (
              await commit(
                x => addSpace(x, newSpace(name, profile, caps, reuse)),
                "Espacio creado."
              )
            ) {
              close();
              setPage("library");
              setQuery("");
            }
          }}
        />
      )}
      {modal === "activity" && (
        <NameEditor
          title={`Agregar ${activityLabel.toLocaleLowerCase()}`}
          initial=""
          label="Título"
          busy={busy}
          error={showError}
          onClose={close}
          onSave={async name => {
            if (
              await commit(
                x => createActivity(x, name),
                `${activityLabel} agregado a la biblioteca.`
              )
            ) {
              close();
              setQuery("");
            }
          }}
        />
      )}
      {modal === "rename" && selectedSpace && (
        <NameEditor
          title="Renombrar espacio"
          initial={selectedSpace.space.name}
          label="Nombre"
          busy={busy}
          error={showError}
          onClose={close}
          onSave={async name => {
            if (await commit(x => renameSpace(x, selectedSpace.space.id, name))) close();
          }}
        />
      )}
      {modal === "copy" && selectedSpace && (
        <CopyEditor
          source={selectedSpace}
          busy={busy}
          error={showError}
          onClose={close}
          onSave={async (name, mode) => {
            if (
              await commit(
                x => addSpace(x, copySpace(selectedSpace, name, mode)),
                "Copia independiente creada."
              )
            )
              close();
          }}
        />
      )}
      {modal === "import" && preview && (
        <ImportEditor
          preview={preview}
          busy={busy}
          error={showError}
          onClose={close}
          onSave={async mode => {
            if (await commit(x => applyImport(x, preview, mode), "Respaldo importado.")) {
              close();
              setPage("library");
              setQuery("");
            }
          }}
        />
      )}
      {modal === "detail" && selectedActivity && (
        <Dialog title={selectedActivity.title} onClose={close}>
          <p>{selectedActivity.notes || "Sin notas."}</p>
          <dl>
            <dt>Prioridad</dt>
            <dd>{labelPriority(selectedActivity.priority)}</dd>
            <dt>Accesos</dt>
            <dd>{selectedActivity.accesses.length}</dd>
            <dt>Partes</dt>
            <dd>{selectedActivity.parts.length}</dd>
            <dt>Ejecuciones</dt>
            <dd>{selectedActivity.executions.length}</dd>
            <dt>Sesiones</dt>
            <dd>{selectedActivity.sessions.length}</dd>
          </dl>
          <p>El detalle completo y la edición de relaciones se habilitarán en B4.</p>
        </Dialog>
      )}
      {restoreConfirm && undo && (
        <Dialog
          title="Recuperar revisión anterior"
          busy={busy}
          onClose={() => setRestoreConfirm(false)}
          footer={
            <>
              <Button onClick={() => setRestoreConfirm(false)} disabled={busy}>
                Cancelar
              </Button>
              <Button variant="danger" disabled={busy} onClick={() => void restore(w.revision)}>
                Recuperar revisión {undo.revision}
              </Button>
            </>
          }
        >
          <p>
            Se sustituirá el estado actual por el respaldo de {undo.spaces.length} espacios. La
            revisión actual quedará disponible como respaldo de recuperación.
          </p>
          {showError}
        </Dialog>
      )}
    </div>
  );
}
