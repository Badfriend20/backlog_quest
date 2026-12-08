import type { QuestData } from "../../../shared/kernel/quest";
import { CheckRow, ResponsiveFilters } from "../../../shared/ui";
import { activityStatusLabel, capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import type { LibrarySort } from "../domain/librarySort";
import type { LibraryFilters } from "./useLibraryFilters";
export function LibraryFiltersPanel({
  data,
  filters,
}: {
  data: QuestData;
  filters: LibraryFilters;
}) {
  const terms = useVocabulary();
  const {
    favoriteOnly,
    setFavoriteOnly,
    showArchived,
    setShowArchived,
    query,
    setQuery,
    status,
    setStatus,
    priority,
    setPriority,
    device,
    setDevice,
    channel,
    setChannel,
    order,
    setOrder,
    showPrivate,
    setShowPrivate,
    statuses,
    devices,
    activeFilters,
    clearFilters,
    tag,
    setTag,
    content,
    setContent,
  } = filters;
  const tags = [
    ...new Set(data.games.filter(game => showPrivate || !game.private).flatMap(game => game.tags)),
  ].sort((a, b) => a.localeCompare(b, "es"));
  return (
    <ResponsiveFilters
      count={activeFilters}
      onClear={clearFilters}
      search={
        <label className="search-field">
          <span>Buscar</span>
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={`${capitalizeTerm(terms.activity)}, ${terms.content}, ${terms.resource}…`}
          />
        </label>
      }
    >
      <section className="filter-panel">
        <label>
          <span>Estado</span>
          <select value={status} onChange={event => setStatus(event.target.value)}>
            <option>Todos</option>
            {statuses.map(item => (
              <option key={item} value={item}>
                {activityStatusLabel(item, terms)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Prioridad</span>
          <select value={priority} onChange={event => setPriority(event.target.value)}>
            <option>Todas</option>
            {data.catalogs.priorities.map(item => (
              <option key={item.id} value={item.label}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{capitalizeTerm(terms.channel)}</span>
          <select
            value={channel}
            onChange={event => {
              setChannel(event.target.value);
              setDevice("Todos");
            }}
          >
            <option value="Todos">Todos</option>
            {data.catalogs.platforms
              .filter(item => item.active || item.id === channel)
              .map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          <span>{capitalizeTerm(terms.resource)}</span>
          <select value={device} onChange={event => setDevice(event.target.value)}>
            <option>Todos</option>
            {devices.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Orden de {capitalizeTerm(terms.collection)}</span>
          <select value={order} onChange={event => setOrder(event.target.value as LibrarySort)}>
            <option value="unfinished-title">Pendientes primero · A–Z</option>
            <option value="title">Alfabético · A–Z</option>
            <option value="priority">Prioridad</option>
            <option value="recent">Actividad reciente</option>
          </select>
        </label>
        <label>
          Etiqueta
          <select value={tag} onChange={e => setTag(e.target.value)}>
            <option value="">Todas</option>
            {tags.map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          {capitalizeTerm(terms.content)}
          <input value={content} onChange={e => setContent(e.target.value)} />
        </label>
        <CheckRow>
          <input
            type="checkbox"
            checked={favoriteOnly}
            onChange={e => setFavoriteOnly(e.target.checked)}
          />
          <span>Solo favoritos</span>
        </CheckRow>
        <CheckRow>
          <input
            type="checkbox"
            checked={showArchived}
            onChange={e => setShowArchived(e.target.checked)}
          />
          <span>Incluir archivados</span>
        </CheckRow>
        <CheckRow>
          <input
            type="checkbox"
            checked={showPrivate}
            onChange={event => setShowPrivate(event.target.checked)}
          />
          <span>Mostrar privados</span>
        </CheckRow>
      </section>
    </ResponsiveFilters>
  );
}
