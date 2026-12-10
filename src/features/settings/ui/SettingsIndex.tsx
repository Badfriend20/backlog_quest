import { useState } from "react";
import { Button, Icon, VisuallyHidden } from "../../../shared/ui";
import { searchSettings, SETTINGS_OPTIONS } from "../domain/settingsSearch";
import { SettingsIndexScope } from "./SettingsIndexStyles";

const groups = [
  { id: "appearance", label: "Personalización" },
  { id: "catalogs", label: "Juegos y catálogos" },
  { id: "plan", label: "Lista y planificación" },
  { id: "data", label: "Datos y espacios" },
  { id: "app", label: "Aplicación" },
  { id: "advanced", label: "Herramientas avanzadas" },
] as const;

export function SettingsIndex({ onNavigate }: { onNavigate(id: string): void }) {
  const [query, setQuery] = useState("");
  const results = query.trim() ? searchSettings(query) : SETTINGS_OPTIONS;
  return (
    <SettingsIndexScope>
      <label className="settings-index-search">
        <Icon name="search" size={20} />
        <VisuallyHidden>Buscar en configuración</VisuallyHidden>
        <input
          placeholder="Tema, respaldo, privacidad…"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        {query && (
          <Button variant="text" aria-label="Limpiar búsqueda" onClick={() => setQuery("")}>
            <Icon name="close" size={18} />
          </Button>
        )}
      </label>
      <div className="settings-index-grid">
        {groups.map(group => {
          const entries = results.filter(option => option.category === group.id);
          if (!entries.length) return null;
          return (
            <section className="settings-index-group" key={group.id} aria-label={group.label}>
              <h2>{group.label}</h2>
              <div className="settings-index-entries">
                {entries.map(option => (
                  <Button
                    key={option.id}
                    className="settings-index-entry"
                    aria-label={option.label}
                    data-danger={option.id === "danger"}
                    onClick={() => onNavigate(option.id)}
                  >
                    <span>
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                    <Icon name="right" size={18} />
                  </Button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {!results.length && <p role="status">No se encontraron opciones.</p>}
    </SettingsIndexScope>
  );
}
