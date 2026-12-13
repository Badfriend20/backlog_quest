import { useEffect, useRef, useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import { gameSearchText, normalize } from "../../../shared/kernel/questSelectors";
import { Button, CardSurface, EntityThumbnail } from "../../../shared/ui";
import { useVocabulary } from "../../../shared/vocabulary";

export function GlobalSearch({ data, onSelect }: { data: QuestData; onSelect(id: string): void }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const terms = useVocabulary();
  const term = normalize(query.trim());
  const matches = term
    ? data.games
        .filter(
          game =>
            (!game.private || !data.preferences.hidePrivateByDefault) &&
            gameSearchText(game).includes(term)
        )
        .slice(0, 12)
    : [];
  return (
    <section className="global-search">
      <label>
        Buscar en {terms.collection}
        <input
          ref={input}
          data-initial-focus
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={`Título, ${terms.content} o ${terms.variant}`}
        />
      </label>
      <p>Abre la ficha de una actividad del catálogo, sin modificar los filtros de las listas.</p>
      {term && (
        <CardSurface>
          <Button size="compact" onClick={() => setQuery("")}>
            Limpiar búsqueda
          </Button>
          {matches.length ? (
            matches.map(game => (
              <Button
                key={game.id}
                fullWidth
                onClick={() => {
                  setQuery("");
                  onSelect(game.id);
                }}
              >
                <EntityThumbnail src={game.cover} label={game.title} size="tiny" />
              </Button>
            ))
          ) : (
            <p>Sin coincidencias.</p>
          )}
        </CardSurface>
      )}
    </section>
  );
}
