import type { AppView } from "../../../shared/kernel/quest";
import { Button, Eyebrow, Icon } from "../../../shared/ui";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import { navigationItems } from "./NavigationItems";

export function AppTopbar({
  view,
  workspaceName,
  onSearch,
  onQuick,
  onCustomize,
  onCreateGame,
}: {
  view: AppView;
  workspaceName?: string;
  onSearch(): void;
  onQuick(): void;
  onCustomize(): void;
  onCreateGame(): void;
}) {
  const terms = useVocabulary();
  return (
    <header className="topbar" data-view={view}>
      <div>
        <Eyebrow>{workspaceName ? `ESPACIO · ${workspaceName}` : "PROGRESO LOCAL"}</Eyebrow>
        <h1>{navigationItems(terms).find(item => item.id === view)?.label}</h1>
      </div>
      <div className="topbar-actions">
        <Button aria-label="Buscar globalmente" title="Buscar globalmente" onClick={onSearch}>
          <Icon name="search" size={20} />
        </Button>
        <Button aria-label="Acciones rápidas" onClick={onQuick}>
          <Icon name="settings" size={18} />
          <span>{view === "dashboard" || view === "queue" ? "Acciones" : "Acciones rápidas"}</span>
        </Button>
        <Button variant={view === "settings" ? "ghost" : "primary"} onClick={onCreateGame}>
          + {capitalizeTerm(terms.activity)}
        </Button>
        {view === "dashboard" && (
          <Button
            className="home-customize"
            aria-label="Personalizar inicio"
            aria-haspopup="dialog"
            onClick={onCustomize}
          >
            Personalizar <Icon name="down" size={16} />
          </Button>
        )}
      </div>
    </header>
  );
}
