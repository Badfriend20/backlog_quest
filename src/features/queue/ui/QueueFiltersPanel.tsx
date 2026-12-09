import type { QuestData, QueueFilters } from "../../../shared/kernel/quest";
import { defaultQueueFilters } from "../../../shared/kernel/rotationPreferences";
import { ResponsiveFilters, CheckRow, FormGrid } from "../../../shared/ui";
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
          Buscar en la lista
          <input
            aria-label="Buscar en la lista"
            value={filters.query}
            onChange={e => patch({ query: e.target.value })}
            placeholder={`Título, ${terms.content} o ${terms.resource}`}
          />
        </label>
      }
    >
      <FormGrid as="section" className="filter-panel">
        {fields.map(field => (
          <label key={field.key}>
            {field.label}
            <select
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
        <label>
          Dependencias
          <select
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
            value={filters.availability}
            onChange={e => patch({ availability: e.target.value as QueueFilters["availability"] })}
          >
            <option value="all">Todas</option>
            <option value="ready">Disponible en la fecha</option>
            <option value="future">Futura</option>
          </select>
        </label>
        <label>
          Disponibilidad desde
          <input
            type="date"
            value={filters.dateFrom ?? ""}
            onChange={e => patch({ dateFrom: e.target.value || undefined })}
          />
        </label>
        <label>
          Disponibilidad hasta
          <input
            type="date"
            value={filters.dateTo ?? ""}
            min={filters.dateFrom}
            onChange={e => patch({ dateTo: e.target.value || undefined })}
          />
        </label>
        <CheckRow>
          <input
            type="checkbox"
            checked={filters.showArchived}
            onChange={e => patch({ showArchived: e.target.checked })}
          />
          Incluir archivados
        </CheckRow>
        <CheckRow>
          <input
            type="checkbox"
            checked={filters.showPrivate}
            onChange={e => patch({ showPrivate: e.target.checked })}
          />
          Mostrar privados
        </CheckRow>
      </FormGrid>
    </ResponsiveFilters>
  );
}
