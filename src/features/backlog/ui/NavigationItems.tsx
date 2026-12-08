import type { AppView } from "../../../shared/kernel/quest";
import type { VocabularyTerms } from "../../../shared/kernel/quest";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

import { NavigationIcon } from "./NavigationIcon";

export function navigationItems(
  terms: VocabularyTerms
): ReadonlyArray<{ id: AppView; label: string }> {
  return [
    { id: "dashboard", label: "Inicio" },
    { id: "queue", label: "Lista" },
    { id: "library", label: capitalizeTerm(terms.collection) },
    { id: "schedule", label: "Plan" },
    { id: "history", label: "Historial" },
    { id: "platforms", label: capitalizeTerm(terms.resources) },
    { id: "settings", label: "Configuración" },
  ];
}

interface NavigationItemsProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  secondaryOnly?: boolean;
}

export function NavigationItems({
  activeView,
  onNavigate,
  secondaryOnly = false,
}: Readonly<NavigationItemsProps>) {
  const terms = useVocabulary();
  return navigationItems(terms)
    .slice(secondaryOnly ? 4 : 0)
    .map(item => (
      <button
        type="button"
        key={item.id}
        aria-label={item.label}
        title={item.label}
        className={activeView === item.id ? "nav-button active" : "nav-button"}
        aria-current={activeView === item.id ? "page" : undefined}
        onClick={() => onNavigate(item.id)}
      >
        <NavigationIcon view={item.id} />
        <span>{item.label}</span>
      </button>
    ));
}
