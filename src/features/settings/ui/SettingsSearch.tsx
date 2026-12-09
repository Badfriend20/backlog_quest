import { useState } from "react";
import { Button, CardSurface } from "../../../shared/ui";
import { searchSettings } from "../domain/settingsSearch";
export function SettingsSearch({ onNavigate }: { onNavigate(category: string, id: string): void }) {
  const [query, setQuery] = useState("");
  const results = searchSettings(query);
  return (
    <CardSurface>
      <label>
        Buscar en configuración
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
    </CardSurface>
  );
}
