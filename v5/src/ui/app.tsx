import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { Capability, Appearance, Context } from "../domain/model";
import { activeSpace } from "../application/workspace";
import type { Workspace, WorkspaceContent } from "../application/workspace";
import {
  addSpace,
  applyImport,
  archiveSpace,
  clearSpace,
  deleteArchivedSpace,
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
const demos = import.meta.glob("../../../docs/transformation/contract/examples/0[1-6]-*.json", {
  import: "default",
});
import { validateDocument } from "../domain/validate";
import { Button, Dialog, Empty, Field } from "./primitives";
import { labels, termsFor, capabilityName } from "./labels";
const Library = lazy(() => import("./library").then(m => ({ default: m.Library })));
const ActivityDetail = lazy(() =>
  import("./activity-detail").then(m => ({ default: m.ActivityDetail }))
);
const CatalogPage = lazy(() => import("./catalog-page").then(m => ({ default: m.CatalogPage })));
const PresetSettings = lazy(() =>
  import("./preset-settings").then(m => ({ default: m.PresetSettings }))
);
const RunLibrary = lazy(() => import("./run-library").then(m => ({ default: m.RunLibrary })));
import { CoreSettings } from "./core-settings";
const QueuePage = lazy(() => import("./queue-page").then(m => ({ default: m.QueuePage })));
import { HomePage } from "./home-page";
const PlanningSettings = lazy(() =>
  import("./agenda-page").then(m => ({ default: m.PlanningSettings }))
);
import { PeriodGoals } from "./period-goals";
import { ThemeEditor } from "./theme-editor";
import { inspectPalette, resolvePalette } from "../domain/theme";
import { CreateActivityEditor } from "./create-activity";
import { createFromPreset } from "../application/core";
import { NameEditor, SpaceEditor, CopyEditor, ImportEditor } from "./editors";
import { SettingsIndex } from "./settings-index";
import { ProtectedSpaceAction } from "./protected-space-action";

const message = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error inesperado.");
type Page = "home" | "library" | "settings" | "catalogs" | "runs" | "queue";
type Commit = (fn: (w: Workspace) => WorkspaceContent, success?: string) => Promise<boolean>;
type Modal =
  "space" | "activity" | "import" | "copy" | "rename" | "detail" | "clear" | "delete" | null;
const repo = new IndexedDbRepository();
const rpc =
  typeof BroadcastChannel === "undefined"
    ? null
    : new BroadcastChannel("backlog-quest-v6-revisions");

export function App() {
  const [w, setW] = useState<Workspace | null>(null);
  const [loadError, setLoadError] = useState("");
  const [recovery, setRecovery] = useState<{ snapshot: Workspace; revision: number } | null>(null);
  const [page, updatePage] = useState<Page>("home");
  const setPage = useCallback((next: Page) => {
    // Never copy the dialog marker into a route entry.
    if (window.history.state?.bqPage !== next) {
      if (window.history.state?.bqDialog) window.history.replaceState({ bqPage: next }, "");
      else window.history.pushState({ bqPage: next }, "");
    }
    updatePage(next);
  }, []);
  useEffect(() => {
    window.history.replaceState({ bqPage: "home" }, "");
    const onBack = (e: PopStateEvent) => {
      const next = e.state?.bqPage;
      if (["home", "library", "settings", "catalogs", "runs", "queue"].includes(next))
        updatePage(next);
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);
  const [searchRequest, setSearchRequest] = useState(0);
  const [demoProfile, setDemoProfile] = useState("gaming");
  const [modal, setModal] = useState<Modal>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const [updateStatus, setUpdateStatus] = useState("");
  const safeToReload = useRef(true);
  const [updates] = useState(() => setupUpdates(setUpdateStatus, () => safeToReload.current));
  const [selected, setSelected] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [undo, setUndo] = useState<Workspace | null>(null);
  const [restoreConfirm, setRestoreConfirm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [initialRun, setInitialRun] = useState<string>();
  const [initialContext, setInitialContext] = useState<Context>();
  useEffect(() => {
    safeToReload.current = !busy && !modal && !restoreConfirm;
  }, [busy, modal, restoreConfirm]);
  const space = w ? activeSpace(w) : undefined;
  const planning = space?.settings.capabilities.includes("planning") ?? false;

  const open = useCallback((next: Modal, id = "") => {
    setError("");
    setFeedback("");
    setSelected(id);
    setInitialRun(undefined);
    setInitialContext(undefined);
    setModal(next);
  }, []);

  useEffect(() => {
    if (!space || modal || busy) return;
    const shortcuts = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        document.querySelector("dialog[open]")
      )
        return;
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPage("library");
        setSearchRequest(n => n + 1);
      } else if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        event.key.toLowerCase() === "n"
      ) {
        event.preventDefault();
        open("activity");
      }
    };
    document.addEventListener("keydown", shortcuts);
    return () => document.removeEventListener("keydown", shortcuts);
  }, [space, modal, busy, open, setPage]);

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
      return true;
    } catch (e) {
      setError(message(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  function close() {
    setError("");
    setModal(null);
    setPreview(null);
  }
  function openSuggestion(aid: string, context: Context) {
    open("detail", aid);
    setInitialContext(context);
  }
  function openRun(aid: string, rid?: string) {
    open("detail", aid);
    setInitialRun(rid);
  }
  const current = space?.settings.appearance;
  const theme = current?.theme ?? "midnight";
  const scale = current?.fontScale ?? 1;
  const customTheme = theme === "custom" ? inspectPalette(resolvePalette(current)) : undefined;
  const terms = termsFor(space);
  const activityLabel = terms.activity;
  const collection = terms.collection;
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
    ...(planning ? [{ id: "queue" as const, icon: "☰", label: "Lista" }] : []),
    { id: "library", icon: "▦", label: collection },
    {
      id: "runs",
      icon: "◷",
      label: planning
        ? "Plan"
        : (space?.settings.vocabulary?.executions ??
          (space?.settings.profile === "reading" || space?.settings.profile === "learning"
            ? terms.executions
            : "Actividad")),
    },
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
      data-theme={theme === "custom" && !customTheme?.css ? "midnight" : theme}
      data-density={current?.density ?? "comfortable"}
      data-motion={current?.motion ?? "system"}
      style={{ "--font-scale": scale, ...customTheme?.css } as React.CSSProperties}
    >
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon" aria-hidden>
            ▦
          </span>
          <div>
            <strong>Backlog Quest</strong>
            <small>{import.meta.env.VITE_BQ_VERSION ?? "5.0.0-alpha.5"}</small>
          </div>
        </div>
        <div className="topbar-actions">
          <Button
            variant="quiet"
            aria-label="Buscar en biblioteca"
            title={space?.settings.showTooltips === false ? undefined : "Buscar (Ctrl/⌘ + K)"}
            disabled={!space || busy}
            onClick={() => {
              setPage("library");
              setSearchRequest(n => n + 1);
            }}
          >
            <span aria-hidden="true">⌕</span>
          </Button>
          <Button
            variant="quiet"
            aria-label={"Agregar " + activityLabel.toLocaleLowerCase("es")}
            title={
              space?.settings.showTooltips === false
                ? undefined
                : "Agregar " + activityLabel + " (Alt+N)"
            }
            disabled={!space || busy}
            onClick={() => open("activity")}
          >
            <span aria-hidden="true">+</span>
          </Button>
          <Button variant="quiet" aria-label="Configuración" onClick={() => setPage("settings")}>
            ⋯
          </Button>
        </div>
      </header>
      <nav className="nav" aria-label="Navegación principal">
        {nav.map(n => (
          <Button
            key={n.id}
            variant="quiet"
            className={page === n.id ? "nav-active" : ""}
            aria-current={page === n.id ? "page" : undefined}
            aria-label={n.label}
            title={space?.settings.showTooltips === false ? undefined : n.label}
            onClick={() => {
              setPage(n.id);
              setError("");
              setFeedback("");
            }}
          >
            <span aria-hidden>{n.icon}</span>
            <span className="nav-label">{n.label}</span>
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
          {modal !== "detail" && <span>{feedback}</span>}
          {!modal && feedback && undo && !busy && (
            <Button variant="quiet" onClick={() => setRestoreConfirm(true)}>
              Deshacer último cambio
            </Button>
          )}
        </div>
        {!modal && showError}
        <Suspense fallback={<p role="status">Cargando vista…</p>}>
          {page === "settings" ? (
            <>
              <h1>Configuración</h1>
              <SettingsIndex
                hasSpace={!!space}
                planning={planning}
                goals={!!space?.settings.capabilities.includes("goals")}
              />
              {space && (
                <section className="panel">
                  <h2 id="settings-catalogs" tabIndex={-1}>
                    Relaciones y catálogos
                  </h2>
                  <Button variant="primary" onClick={() => setPage("catalogs")}>
                    Administrar catálogos
                  </Button>
                </section>
              )}
              {space && (
                <>
                  <CoreSettings
                    key={space.space.id}
                    space={space}
                    busy={busy}
                    error={showError}
                    commit={commit}
                  />
                  <Suspense fallback={<p role="status">Cargando plantillas…</p>}>
                    <PresetSettings
                      key={space.space.id}
                      space={space}
                      busy={busy}
                      commit={commit}
                      error={showError}
                    />
                  </Suspense>
                </>
              )}
              <section className="panel">
                <h2 id="settings-spaces" tabIndex={-1}>
                  Espacios
                </h2>
                {w.spaces.map(s => (
                  <div className="space-item" key={s.space.id}>
                    <div>
                      <strong>{s.space.name}</strong>
                      <small>
                        {profileNames[s.settings.profile]} · {s.activities.length}{" "}
                        {termsFor(s).activities.toLocaleLowerCase("es")}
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
                      {s.space.archived ? (
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() => open("delete", s.space.id)}
                        >
                          Eliminar espacio
                        </Button>
                      ) : s.space.id === w.activeSpaceId ? (
                        <Button
                          variant="danger"
                          disabled={
                            busy ||
                            (!s.activities.length && !s.events.length && !s.planning.queue.length)
                          }
                          onClick={() => open("clear", s.space.id)}
                        >
                          Vaciar espacio
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
                <Button onClick={() => open("space")} variant="primary">
                  Crear espacio
                </Button>
                <Field label="Perfil de demostración">
                  <select value={demoProfile} onChange={e => setDemoProfile(e.target.value)}>
                    {Object.entries(profileNames).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Button
                  disabled={busy}
                  onClick={async () => {
                    try {
                      const entry = Object.entries(demos).find(([path]) =>
                        path.endsWith("-" + demoProfile + ".json")
                      );
                      if (!entry) throw Error("No existe el perfil de ejemplo.");
                      const d = validateDocument(await entry[1]());
                      if (d.format === "backlog-quest-space")
                        void commit(
                          x => addSpace(x, copySpace(d, "Demostración", "complete")),
                          "Demostración creada por separado."
                        );
                    } catch (e) {
                      setError(message(e));
                    }
                  }}
                >
                  Crear demostración
                </Button>
              </section>
              {space && (
                <>
                  <section className="panel">
                    <h2 id="settings-appearance" tabIndex={-1}>
                      Apariencia
                    </h2>
                    <Field
                      label="Tema"
                      hint={
                        theme === "custom" && !customTheme?.css
                          ? "La paleta personalizada se conserva, pero no cumple contraste. Se muestra Midnight hasta corregirla."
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
                          <option key={t} value={t}>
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
                    <ThemeEditor
                      key={space.space.id}
                      space={space}
                      busy={busy}
                      error={showError}
                      commit={commit}
                    />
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
                  {planning && (
                    <PlanningSettings
                      key={space.space.id}
                      space={space}
                      busy={busy}
                      commit={commit}
                      error={showError}
                    />
                  )}
                  {space.settings.capabilities.includes("goals") && (
                    <PeriodGoals
                      key={space.space.id}
                      space={space}
                      busy={busy}
                      commit={commit}
                      error={showError}
                      editable
                    />
                  )}
                  <section className="panel">
                    <h2 id="settings-capabilities" tabIndex={-1}>
                      Capacidades
                    </h2>
                    <p>
                      Las preferencias se conservan aunque se desactive una capacidad. Las
                      relaciones existentes siguen disponibles en su detalle. La agenda aparece al
                      activar planificación y agenda.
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
                        {capabilityName(space, c)}
                      </label>
                    ))}
                  </section>
                </>
              )}
              <section className="panel">
                <h2 id="settings-backup" tabIndex={-1}>
                  Datos y respaldo
                </h2>
                <p>
                  Los respaldos incluyen los datos privados, si existen. Solamente se admite JSON
                  v6.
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
                <h2 id="settings-app" tabIndex={-1}>
                  Aplicación
                </h2>
                <p role="status">{updateStatus || "Los datos permanecen en este navegador."}</p>
                <div className="actions">
                  <Button onClick={() => void updates.check()}>Buscar actualización</Button>
                  <Button
                    disabled={!updateStatus.startsWith("Hay una actualización") || busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          "¿Aplicar la actualización y recargar? Guarda primero todos los cambios pendientes."
                        )
                      )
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
          ) : page === "catalogs" ? (
            <Suspense fallback={<p role="status">Cargando catálogos…</p>}>
              <CatalogPage
                key={space.space.id}
                workspace={w}
                space={space}
                busy={busy}
                error={showError}
                commit={commit}
                onBack={() => setPage("settings")}
              />
            </Suspense>
          ) : page === "queue" && planning ? (
            <QueuePage
              key={space.space.id}
              space={space}
              busy={busy}
              error={showError}
              commit={commit}
              onOpen={aid => open("detail", aid)}
              onStart={openSuggestion}
              onLibrary={() => setPage("library")}
            />
          ) : page === "runs" ? (
            <RunLibrary
              key={space.space.id}
              space={space}
              onOpen={openRun}
              busy={busy}
              commit={commit}
              error={showError}
            />
          ) : page === "home" ? (
            <HomePage
              key={space.space.id}
              space={space}
              busy={busy}
              error={showError}
              commit={commit}
              onLibrary={() => setPage("library")}
              onQueue={() => setPage("queue")}
              onOpen={openRun}
              onStart={openSuggestion}
            />
          ) : (
            <Library
              key={space.space.id}
              space={space}
              busy={busy}
              error={showError}
              commit={commit}
              activityLabel={activityLabel}
              collection={collection}
              searchRequest={searchRequest}
              onCreate={() => open("activity")}
              onOpen={aid => open("detail", aid)}
            />
          )}
        </Suspense>
      </main>
      {(modal === "clear" || modal === "delete") && selectedSpace && (
        <ProtectedSpaceAction
          key={selectedSpace.space.id + modal + w.revision}
          space={selectedSpace}
          action={modal}
          busy={busy}
          error={showError}
          onClose={close}
          onConfirm={async confirmation => {
            const success = await commit(
              x =>
                modal === "clear"
                  ? clearSpace(x, selectedSpace.space.id, confirmation)
                  : deleteArchivedSpace(x, selectedSpace.space.id, confirmation),
              modal === "clear" ? "Espacio vaciado." : "Espacio eliminado."
            );
            if (success) close();
          }}
        />
      )}
      {modal === "space" && (
        <SpaceEditor
          spaces={w.spaces}
          busy={busy}
          error={showError}
          onClose={close}
          onSave={async (name, profile, caps, reuse, settings) => {
            if (
              await commit(
                x => addSpace(x, newSpace(name, profile, caps, reuse, settings)),
                "Espacio creado."
              )
            ) {
              close();
              setPage("library");
            }
          }}
        />
      )}
      {modal === "activity" && space && (
        <CreateActivityEditor
          space={space}
          title={`Agregar ${activityLabel.toLocaleLowerCase()}`}
          busy={busy}
          error={showError}
          onClose={close}
          onSave={async (name, preset) => {
            if (
              await commit(
                w => (preset ? createFromPreset(w, name, preset) : createActivity(w, name)),
                `Nuevo registro en «${collection}».`
              )
            )
              close();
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
            }
          }}
        />
      )}
      {modal === "detail" && selectedActivity && space && (
        <Suspense fallback={<p role="status">Cargando detalle…</p>}>
          <ActivityDetail
            key={selectedActivity.id}
            space={space}
            activity={selectedActivity}
            busy={busy}
            error={showError}
            commit={commit}
            initialRun={initialRun}
            initialContext={initialContext}
            onClose={close}
            feedback={feedback}
            onUndo={
              undo && feedback
                ? async () => {
                    if (
                      window.confirm(
                        "¿Recuperar la revisión anterior completa? Se descartará el último cambio del workspace."
                      )
                    ) {
                      if (await restore(w.revision)) close();
                    }
                  }
                : undefined
            }
          />
        </Suspense>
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
