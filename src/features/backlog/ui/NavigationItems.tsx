import type { AppView } from "../../../shared/kernel/quest";
import type { VocabularyTerms } from "../../../shared/kernel/quest";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

export function NavigationIcon({ view }: { view: AppView }) {
  const paths: Record<AppView, string> = {
    dashboard: "M3 10l9-7 9 7v10H3z M9 20v-7h6v7",
    queue: "M9 6h12 M9 12h12 M9 18h12 M3 6h1 M3 12h1 M3 18h1",
    library: "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z",
    schedule: "M4 6h16v14H4z M8 3v6 M16 3v6 M4 10h16 M8 14h2 M14 14h2",
    history: "M12 7v6l4 2 M3 12a9 9 0 1 0 3-7 M3 4v5h5",
    platforms: "M3 5h18v12H3z M8 21h8 M12 17v4",
    settings: "M4 7h16 M4 12h16 M4 17h16 M8 4v6 M16 9v6 M10 14v6",
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[view]}/></svg>;
}

export function navigationItems(
  terms: VocabularyTerms
): ReadonlyArray<{ id: AppView; label: string; icon: string }> {
  return [
    { id: "dashboard", label: "Inicio", icon: "👾" },
    { id: "queue", label: "Lista", icon: "🎯" },
    { id: "library", label: capitalizeTerm(terms.collection), icon: "🗂️" },
    { id: "schedule", label: "Plan", icon: "📅" },
    { id: "history", label: "Historial", icon: "🏆" },
    { id: "platforms", label: capitalizeTerm(terms.resources), icon: "🧰" },
    { id: "settings", label: "Configuración", icon: "⚙️" },
  ];
}

interface NavigationItemsProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

export function NavigationItems({ activeView, onNavigate }: Readonly<NavigationItemsProps>) {
  const terms = useVocabulary();
  return navigationItems(terms).map(item => (
    <button
      type="button"
      key={item.id}
      className={activeView === item.id ? "nav-button active" : "nav-button"}
      aria-current={activeView === item.id ? "page" : undefined}
      onClick={() => onNavigate(item.id)}
    >
      <NavigationIcon view={item.id}/>
      <span>{item.label}</span>
    </button>
  ));
}
