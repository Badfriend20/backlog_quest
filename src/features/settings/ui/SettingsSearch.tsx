import { useState } from "react";
import { Button, Icon, VisuallyHidden } from "../../../shared/ui";
import { searchSettings } from "../domain/settingsSearch";
export function SettingsSearch({ onNavigate }: { onNavigate(category: string, id: string): void }) {
  const [query, setQuery] = useState("");
  const results = searchSettings(query);
  return (
    <div className="settings-search">
      <label>
        <Icon name="search" size={20} />
        <VisuallyHidden>Buscar en configuración</VisuallyHidden>
        <input
          placeholder="Tema, respaldo, privacidad…"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </label>
      {query.trim() && (
        <div className="button-stack">
          {results.map(result => (
            <Button
              key={result.id}
              onClick={() => {
                onNavigate(result.category, result.id);
                setQuery("");
              }}
            >
              {result.label}
            </Button>
          ))}
          {!results.length && <p>No se encontraron opciones.</p>}
        </div>
      )}
    </div>
  );
}
