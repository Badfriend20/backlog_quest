import type { QuestData, QueueFilters } from "../../../shared/kernel/quest";
import { defaultQueueFilters } from "../../../shared/kernel/rotationPreferences";
import { Disclosure, Icon, ResponsiveFilters, Switch } from "../../../shared/ui";
import { FilterGrid, FilterSections } from "./QueueFilterStyles";
import { useVocabulary, capitalizeTerm } from "../../../shared/vocabulary";
export function QueueFiltersPanel({
  data,
  filters,
  onChange,
  searchInPanel = true,
}: {
  data: QuestData;
  filters: QueueFilters;
  onChange(value: QueueFilters): void;
  searchInPanel?: boolean;
}) {
  const terms = useVocabulary();
  const defaults = defaultQueueFilters(!data.preferences.hidePrivateByDefault);
  const count =
    Object.keys(defaults).filter(
      key => defaults[key as keyof QueueFilters] !== filters[key as keyof QueueFilters]
    ).length +
    Number(Boolean(filters.dateFrom)) +
    Number(Boolean(filters.dateTo));
  const advancedCount =
    (["dependency", "availability", "showArchived", "showPrivate"] as const).filter(
      key => defaults[key] !== filters[key]
    ).length +
    Number(Boolean(filters.dateFrom)) +
    Number(Boolean(filters.dateTo));
  const patch = (value: Partial<QueueFilters>) => onChange({ ...filters, ...value });
  const tags = [
    ...new Set(data.games.filter(g => filters.showPrivate || !g.private).flatMap(g => g.tags)),
  ].sort();
  const fields = [
    { key: "state", label: "Estado", options: data.catalogs.queueStates.map(x => [x.id, x.label]) },
    {
      key: "priority",
      label: "Prioridad",
      options: data.catalogs.priorities.map(x => [x.label, x.label]),
    },
    {
      key: "channel",
      label: capitalizeTerm(terms.channel),
      options: data.catalogs.platforms.map(x => [x.id, x.name]),
    },
    {
      key: "resource",
      label: capitalizeTerm(terms.resource),
      options: data.platforms.map(x => [x.id, x.name]),
    },
    { key: "tag", label: "Etiqueta", options: tags.map(t => [t, t]) },
  ] as const;
  return (
    <ResponsiveFilters
      compact
      searchInPanel={searchInPanel}
      count={count}
      onClear={() => onChange(defaults)}
      search={
        <label className="search-field">
          {searchInPanel ? "Buscar en la lista" : <Icon name="search" size={18} />}
          <input
            aria-label="Buscar en la lista"
            value={filters.query}
            onChange={e => patch({ query: e.target.value })}
            placeholder={`Título, ${terms.content} o ${terms.resource}`}
          />
        </label>
      }
    >
      <FilterSections>
        <h3>Filtros principales</h3>
        <FilterGrid className="filter-panel" aria-label="Filtros principales">
          {fields.map(field => (
            <label key={field.key} className={field.key === "tag" ? "wide-field" : undefined}>
              {field.label}
              <select
                aria-label={field.label}
                value={filters[field.key]}
                onChange={e => patch({ [field.key]: e.target.value })}
              >
                <option value="">Todos</option>
                {field.options.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </FilterGrid>
        <Disclosure
          label="Filtros avanzados"
          description="Dependencias, fechas y visibilidad"
          value={advancedCount || undefined}
          icon="settings"
        >
          <FilterGrid aria-label="Filtros avanzados">
            <label>
              Dependencias
              <select
                aria-label="Dependencias"
                value={filters.dependency}
                onChange={e => patch({ dependency: e.target.value as QueueFilters["dependency"] })}
              >
                <option value="all">Todas</option>
                <option value="ready">Resueltas</option>
                <option value="blocked">Pendientes</option>
              </select>
            </label>
            <label>
              Disponibilidad
              <select
                aria-label="Disponibilidad"
                value={filters.availability}
                onChange={e =>
                  patch({ availability: e.target.value as QueueFilters["availability"] })
                }
              >
                <option value="all">Todas</option>
                <option value="ready">Disponible</option>
                <option value="future">Futura</option>
              </select>
            </label>
            <h4 className="wide-field">Intervalo de disponibilidad</h4>
            <label>
              Desde
              <input
                aria-label="Disponibilidad desde"
                type="date"
                value={filters.dateFrom ?? ""}
                onChange={e => patch({ dateFrom: e.target.value || undefined })}
              />
            </label>
            <label>
              Hasta
              <input
                aria-label="Disponibilidad hasta"
                type="date"
                value={filters.dateTo ?? ""}
                min={filters.dateFrom}
                onChange={e => patch({ dateTo: e.target.value || undefined })}
              />
            </label>
          </FilterGrid>
          <div className="filter-visibility">
            <h4>Visibilidad</h4>
            <Switch
              checked={filters.showArchived}
              onChange={e => patch({ showArchived: e.target.checked })}
            >
              Incluir archivados
            </Switch>
            <Switch
              checked={filters.showPrivate}
              onChange={e => patch({ showPrivate: e.target.checked })}
            >
              Mostrar privados
            </Switch>
          </div>
        </Disclosure>
      </FilterSections>
    </ResponsiveFilters>
  );
}
