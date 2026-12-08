import type { QuestData } from "../../../shared/kernel/quest";
import {
  canonicalActivityStatus,
  activityStatusLabel,
  capitalizeTerm,
  useVocabulary,
} from "../../../shared/vocabulary";
import { ResponsiveFilters, FormGrid, CheckRow, Button } from "../../../shared/ui";
import { localDateKey } from "../../../shared/kernel/rotationPreferences";
import {
  allHistoryRows,
  defaultHistoryFilters,
  historyGames,
  historyResourceKey,
  type HistoryFilters,
} from "../domain/history";
export function HistoryFiltersPanel({
  data,
  filters,
  onChange,
}: {
  data: QuestData;
  filters: HistoryFilters;
  onChange(value: HistoryFilters): void;
}) {
  const terms = useVocabulary();
  const patch = (value: Partial<HistoryFilters>) => onChange({ ...filters, ...value });
  const defaults = defaultHistoryFilters(!data.preferences.hidePrivateByDefault);
  const count = Object.keys(defaults).filter(
    key => defaults[key as keyof HistoryFilters] !== filters[key as keyof HistoryFilters]
  ).length;
  const all = allHistoryRows(data, filters.showPrivate);
  const statuses = [...new Set(all.map(({ play }) => canonicalActivityStatus(play.status)))];
  const channels = [...new Set(all.map(({ play }) => play.platform).filter(Boolean))].sort();
  const devices = [
    ...new Map(
      all.map(({ play }) => [historyResourceKey(play), play.device || "Sin recurso"])
    ).entries(),
  ];
  const fields = [
    {
      key: "activity",
      label: capitalizeTerm(terms.activity),
      options: historyGames(data, { ...defaults, showPrivate: filters.showPrivate }).map(game => [
        game.id,
        game.title,
      ]),
    },
    {
      key: "status",
      label: "Resultado",
      options: statuses.map(status => [status, activityStatusLabel(status, terms)]),
    },
    {
      key: "channel",
      label: capitalizeTerm(terms.channel) + " histórico",
      options: channels.map(name => [name, name]),
    },
    { key: "device", label: capitalizeTerm(terms.resource) + " histórico", options: devices },
  ] as const;
  return (
    <ResponsiveFilters
      count={count}
      onClear={() => onChange(defaults)}
      search={
        <label>
          Buscar
          <input
            placeholder="Buscar en el historial"
            value={filters.query}
            onChange={e => patch({ query: e.target.value })}
          />
        </label>
      }
    >
      <div className="history-toolbar">
        <Button
          onClick={() => {
            const end = new Date();
            const start = new Date(end);
            start.setDate(start.getDate() - 29);
            patch({ from: localDateKey(start), to: localDateKey(end) });
          }}
        >
          Últimos 30 días
        </Button>
        <Button
          onClick={() => {
            const end = new Date();
            patch({
              from: localDateKey(new Date(end.getFullYear(), 0, 1, 12)),
              to: localDateKey(end),
            });
          }}
        >
          Este año
        </Button>
        <Button onClick={() => patch({ from: "", to: "" })}>Todo el historial</Button>
      </div>
      <FormGrid className="history-filters">
        {fields.map(field => (
          <label key={field.key}>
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
        <label>
          Desde
          <input
            type="date"
            value={filters.from}
            max={filters.to || undefined}
            onChange={e => patch({ from: e.target.value })}
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            onChange={e => patch({ to: e.target.value })}
          />
        </label>
        <label>
          Agrupar por
          <select
            value={filters.group}
            onChange={e => patch({ group: e.target.value as HistoryFilters["group"] })}
          >
            <option value="month">Mes</option>
            <option value="year">Año</option>
          </select>
        </label>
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
