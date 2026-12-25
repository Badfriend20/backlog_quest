import { useEffect, useRef, useState } from "react";
import type { AppPreferences, AppView, QuestData } from "../../../shared/kernel/quest";
import { DASHBOARD_MODULES } from "../../../shared/kernel/activityTools";
import { DashboardModulePicker } from "../../dashboard";
import { QueueModePicker, type QueueMode } from "../../queue";
import { Button, Icon, Modal, SegmentedControl } from "../../../shared/ui";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import { AppTopbar } from "./AppTopbar";
import { GlobalSearch } from "./GlobalSearch";
import { navigationItems } from "./NavigationItems";
type Props = {
  view: AppView;
  queueMode: QueueMode;
  onQueueModeChange(mode: QueueMode): void;
  libraryLayout: "grid" | "list";
  onLibraryLayoutChange(layout: "grid" | "list"): void;
  onStartLibrarySelection?(): void;
  onPlanToday(): void;
  workspaceName?: string;
  onManageWorkspaces?(): void;
  data: QuestData;
  onExport(): void;
  onCreateGame(): void;
  onSelect(id: string): void;
  onNavigate(view: AppView): void;
  onPreferencesChange(patch: Partial<AppPreferences>, message: string): void;
};
export function AppToolbar({
  view,
  queueMode,
  onQueueModeChange,
  libraryLayout,
  onLibraryLayoutChange,
  onStartLibrarySelection,
  onPlanToday,
  workspaceName,
  onManageWorkspaces,
  data,
  onExport,
  onCreateGame,
  onSelect,
  onNavigate,
  onPreferencesChange,
}: Props) {
  const terms = useVocabulary();
  const [panel, setPanel] = useState<"search" | "quick" | "customize" | "rotation" | null>(null);
  const pending = useRef<(() => void) | null>(null);
  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || document.querySelector("dialog[open]")) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPanel("search");
        return;
      }
      if (
        event.altKey &&
        event.key.toLowerCase() === "n" &&
        !(
          event.target instanceof HTMLElement &&
          event.target.matches("input,select,textarea,[contenteditable]")
        )
      ) {
        event.preventDefault();
        onCreateGame();
      }
    }
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, [onCreateGame]);
  function choose(action: () => void) {
    pending.current = action;
    window.history.back();
  }
  function close() {
    setPanel(null);
    const action = pending.current;
    pending.current = null;
    action?.();
  }
  let extraAction;
  if (view === "dashboard") {
    extraAction = (
      <Button
        className="home-customize"
        aria-label="Personalizar inicio"
        aria-haspopup="dialog"
        onClick={() => setPanel("customize")}
      >
        Personalizar <Icon name="down" size={16} />
      </Button>
    );
  } else if (view === "queue") {
    extraAction = (
      <Button
        className="queue-mode-action"
        aria-label="Vista de lista"
        aria-description="Cambiar vista y consultar ayuda de rotación"
        aria-expanded={panel === "rotation"}
        aria-haspopup="dialog"
        onClick={() => setPanel("rotation")}
      >
        <Icon name="info" size={16} />
        <span>{queueMode === "manual" ? "Manual" : "Sugerida"}</span>
        <Icon name="down" size={14} />
      </Button>
    );
  } else if (view === "library") {
    extraAction = (
      <SegmentedControl<"grid" | "list">
        label="Distribución de colección"
        value={libraryLayout}
        options={[
          { value: "grid", label: "Cuadrícula", icon: "library" },
          { value: "list", label: "Lista", icon: "queue" },
        ]}
        onChange={onLibraryLayoutChange}
      />
    );
  } else if (view === "schedule") {
    extraAction = (
      <Button onClick={onPlanToday}>
        <Icon name="schedule" size={16} /> Hoy
      </Button>
    );
  }
  return (
    <>
      <AppTopbar
        view={view}
        workspaceName={workspaceName}
        onManageWorkspaces={onManageWorkspaces}
        onSearch={() => setPanel("search")}
        onQuick={() => setPanel("quick")}
        extraAction={extraAction}
        onCreateGame={onCreateGame}
      />
      {panel === "search" && (
        <Modal
          size="sheet"
          eyebrow="BUSCAR"
          title={`Buscar en ${terms.collection}`}
          onClose={close}
        >
          <GlobalSearch data={data} onSelect={id => choose(() => onSelect(id))} />
        </Modal>
      )}
      {panel === "rotation" && (
        <Modal size="sheet" eyebrow="LISTA" title="Vista de lista" onClose={close}>
          <QueueModePicker
            mode={queueMode}
            deferPosition={data.preferences.deferPosition}
            onChange={onQueueModeChange}
          />
          <Button variant="primary" fullWidth onClick={() => window.history.back()}>
            Listo
          </Button>
        </Modal>
      )}
      {panel === "customize" && (
        <Modal size="sheet" eyebrow="INICIO" title="Personalizar inicio" onClose={close}>
          <DashboardModulePicker
            modules={data.preferences.dashboardModules ?? DASHBOARD_MODULES}
            onChange={next =>
              onPreferencesChange({ dashboardModules: next }, "Inicio personalizado.")
            }
          />
        </Modal>
      )}
      {panel === "quick" && (
        <Modal size="sheet" eyebrow="ACCESOS" title="Acciones rápidas" onClose={close}>
          {view === "library" && onStartLibrarySelection && (
            <section aria-label={capitalizeTerm(terms.collection)}>
              <h3>{capitalizeTerm(terms.collection)}</h3>
              <Button fullWidth onClick={() => choose(onStartLibrarySelection)}>
                <Icon name="check" size={16} /> Edición múltiple
              </Button>
            </section>
          )}
          <div className="quick-action-grid">
            <Button variant="primary" onClick={() => choose(onCreateGame)}>
              Agregar {capitalizeTerm(terms.activity)}
            </Button>
            <Button onClick={() => choose(onExport)}>Exportar JSON</Button>
            {navigationItems(terms).map(item => (
              <Button key={item.id} onClick={() => choose(() => onNavigate(item.id))}>
                {item.label}
              </Button>
            ))}
          </div>
          <p>Atajos: Ctrl o Cmd + K para buscar, Alt + N para agregar.</p>
        </Modal>
      )}
    </>
  );
}
