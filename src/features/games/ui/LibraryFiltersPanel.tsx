import type { QuestData } from "../../../shared/kernel/quest";
import {
  Disclosure,
  FilterGrid,
  FilterSections,
  ResponsiveFilters,
  Switch,
} from "../../../shared/ui";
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
  const advancedCount = [
    Boolean(tag),
    Boolean(content),
    favoriteOnly,
    showArchived,
    showPrivate === data.preferences.hidePrivateByDefault,
  ].filter(Boolean).length;
  const tags = [
    ...new Set(data.games.filter(game => showPrivate || !game.private).flatMap(game => game.tags)),
  ].sort((a, b) => a.localeCompare(b, "es"));
  return (
    <ResponsiveFilters
      compact
      searchInPanel
      count={activeFilters}
      onClear={clearFilters}
      search={
        <label className="search-field">
          Buscar en la colección
          <input
            aria-label="Buscar en biblioteca"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={`${capitalizeTerm(terms.activity)}, ${terms.content}, ${terms.resource}…`}
          />
        </label>
      }
    >
      <FilterSections>
        <h3>Filtros principales</h3>
        <FilterGrid aria-label="Filtros principales">
          <label>
            <span>Estado</span>
            <select
              aria-label="Estado"
              value={status}
              onChange={event => setStatus(event.target.value)}
            >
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
            <select
              aria-label="Prioridad"
              value={priority}
              onChange={event => setPriority(event.target.value)}
            >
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
              aria-label={capitalizeTerm(terms.channel)}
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
            <select
              aria-label={capitalizeTerm(terms.resource)}
              value={device}
              onChange={event => setDevice(event.target.value)}
            >
              <option>Todos</option>
              {devices.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="wide-field">
            <span>Orden de {capitalizeTerm(terms.collection)}</span>
            <select
              aria-label={`Orden de ${capitalizeTerm(terms.collection)}`}
              value={order}
              onChange={event => setOrder(event.target.value as LibrarySort)}
            >
              <option value="unfinished-title">Pendientes primero · A–Z</option>
              <option value="title">Alfabético · A–Z</option>
              <option value="priority">Prioridad</option>
              <option value="recent">Actividad reciente</option>
            </select>
          </label>
        </FilterGrid>
        <Disclosure
          label="Filtros avanzados"
          description="Etiquetas, contenido y visibilidad"
          value={advancedCount || undefined}
          icon="settings"
        >
          <FilterGrid aria-label="Filtros avanzados">
            <label className="wide-field">
              Etiqueta
              <select aria-label="Etiqueta" value={tag} onChange={e => setTag(e.target.value)}>
                <option value="">Todas</option>
                {tags.map(value => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label className="wide-field">
              {capitalizeTerm(terms.content)}
              <input value={content} onChange={e => setContent(e.target.value)} />
            </label>
          </FilterGrid>
          <div className="filter-visibility">
            <Switch checked={favoriteOnly} onChange={e => setFavoriteOnly(e.target.checked)}>
              Solo favoritos
            </Switch>
            <Switch checked={showArchived} onChange={e => setShowArchived(e.target.checked)}>
              Incluir archivados
            </Switch>
            <Switch checked={showPrivate} onChange={e => setShowPrivate(e.target.checked)}>
              Mostrar privados
            </Switch>
          </div>
        </Disclosure>
      </FilterSections>
    </ResponsiveFilters>
  );
}
