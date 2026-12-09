import { useId, useRef, useState } from "react";
import type { AppView } from "../../../shared/kernel/quest";
import { Button, Modal, useSessionViewState } from "../../../shared/ui";
import { useVocabulary } from "../../../shared/vocabulary";
import { NavigationItems, navigationItems } from "./NavigationItems";
import { NavigationIcon } from "./NavigationIcon";
import { Icon } from "../../../shared/ui";

interface AppNavigationProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

export function AppNavigation({ activeView, onNavigate }: Readonly<AppNavigationProps>) {
  const terms = useVocabulary();
  const [collapsed, setCollapsed] = useSessionViewState("sidebar:collapsed", false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pending = useRef<AppView | null>(null);
  const navigationId = useId();
  function navigate(view: AppView) {
    onNavigate(view);
  }
  function choose(view: AppView) {
    pending.current = view;
    window.history.back();
  }
  function close() {
    setMobileMenuOpen(false);
    const next = pending.current;
    pending.current = null;
    if (next) onNavigate(next);
  }
  return (
    <>
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>

      <aside className="sidebar" data-collapsed={collapsed}>
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">
            <NavigationIcon view="library" />
          </span>
          <div>
            <strong>Backlog Quest</strong>
            <small>Guardado local · v3.0.0</small>
          </div>
        </div>
        <Button
          aria-label={collapsed ? "Expandir navegación" : "Contraer navegación"}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(value => !value)}
        >
          <Icon name={collapsed ? "right" : "left"} />
          <span className="sidebar-toggle-label">{collapsed ? "Expandir" : "Contraer"}</span>
        </Button>
        <nav aria-label="Navegación principal">
          <NavigationItems activeView={activeView} onNavigate={navigate} />
        </nav>
        <div className="sidebar-note">
          <span className="online-dot" />
          <span>Los cambios se guardan localmente.</span>
        </div>
      </aside>

      <div className="mobile-navigation-root">
        <header className="mobile-app-header">
          <div className="mobile-header-bar">
            <div className="mobile-brand">
              <span className="brand-icon" aria-hidden="true">
                <NavigationIcon view="library" />
              </span>
              <div>
                <strong>Backlog Quest</strong>
                <small>
                  v3.0.0 · {navigationItems(terms).find(item => item.id === activeView)?.label}
                </small>
              </div>
            </div>
            <button
              type="button"
              className="mobile-menu-button"
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileMenuOpen ? navigationId : undefined}
              aria-label={mobileMenuOpen ? "Cerrar navegación" : "Abrir navegación"}
              onClick={() => setMobileMenuOpen(true)}
            >
              <span aria-hidden="true">
                <Icon name={mobileMenuOpen ? "close" : "menu"} size={24} />
              </span>
            </button>
          </div>
        </header>
        <nav className="mobile-bottom-nav" aria-label="Accesos principales">
          {navigationItems(terms)
            .slice(0, 4)
            .map(item => (
              <button
                type="button"
                key={item.id}
                aria-current={activeView === item.id ? "page" : undefined}
                onClick={() => navigate(item.id)}
              >
                <span aria-hidden="true" className="bottom-icon">
                  <NavigationIcon view={item.id} />
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          <button
            type="button"
            aria-current={
              ["history", "platforms", "settings"].includes(activeView) ? "page" : undefined
            }
            aria-expanded={mobileMenuOpen}
            aria-controls={mobileMenuOpen ? navigationId : undefined}
            onClick={() => setMobileMenuOpen(true)}
          >
            <span aria-hidden="true" className="bottom-icon">
              <Icon name="more" size={22} />
            </span>
            <span>Más</span>
          </button>
        </nav>
      </div>
      {mobileMenuOpen && (
        <Modal size="sheet" eyebrow="NAVEGACIÓN" title="Más secciones" onClose={close}>
          <nav id={navigationId} aria-label="Secciones adicionales" className="more-navigation">
            <NavigationItems activeView={activeView} onNavigate={choose} secondaryOnly />
          </nav>
        </Modal>
      )}
    </>
  );
}
