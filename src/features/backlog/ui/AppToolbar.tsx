import { useEffect, useRef, useState } from "react";
import type { AppView, QuestData } from "../../../shared/kernel/quest";
import { Button, Modal } from "../../../shared/ui";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import { AppTopbar } from "./AppTopbar";
import { GlobalSearch } from "./GlobalSearch";
import { navigationItems } from "./NavigationItems";
type Props = {
  view: AppView;
  workspaceName?: string;
  data: QuestData;
  onExport(): void;
  onCreateGame(): void;
  onSelect(id: string): void;
  onNavigate(view: AppView): void;
};
export function AppToolbar({
  view,
  workspaceName,
  data,
  onExport,
  onCreateGame,
  onSelect,
  onNavigate,
}: Props) {
  const terms = useVocabulary();
  const [panel, setPanel] = useState<"search" | "quick" | null>(null);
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
  return (
    <>
      <AppTopbar
        view={view}
        workspaceName={workspaceName}
        onSearch={() => setPanel("search")}
        onQuick={() => setPanel("quick")}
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
      {panel === "quick" && (
        <Modal size="sheet" eyebrow="ACCESOS" title="Acciones rápidas" onClose={close}>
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
