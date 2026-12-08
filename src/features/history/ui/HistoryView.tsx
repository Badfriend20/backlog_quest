import { useState } from "react";
import { useSessionViewState, Button, Stack } from "../../../shared/ui";
import type { QuestData } from "../../../shared/kernel/quest";
import { useVocabulary } from "../../../shared/vocabulary";
import {
  defaultHistoryFilters,
  filterHistory,
  groupHistory,
  historyCsv,
  historyStats,
  type HistoryRow,
} from "../domain/history";
import { HistoryScope } from "./HistoryStyles";
import { HistoryStatistics } from "./HistoryStatistics";
import { HistoryFiltersPanel } from "./HistoryFiltersPanel";
import { HistoryRows } from "./HistoryRows";
import { HistoryJourneyModal } from "./HistoryJourneyModal";
export function HistoryView({
  data,
  onSelectGame,
}: {
  data: QuestData;
  onSelectGame(id: string): void;
}) {
  const terms = useVocabulary();
  const [filters, setFilters] = useSessionViewState(
    "history:filters:v2",
    defaultHistoryFilters(!data.preferences.hidePrivateByDefault)
  );
  const [selected, setSelected] = useState<HistoryRow | null>(null);
  const rows = filterHistory(data, filters);
  const stats = historyStats(data, filters, rows);
  function download() {
    const url = URL.createObjectURL(
      new Blob([historyCsv(rows)], { type: "text/csv;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "backlog-quest-historial.csv";
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <HistoryScope>
      <Stack>
        <HistoryFiltersPanel data={data} filters={filters} onChange={setFilters} />
        <HistoryStatistics stats={stats} rows={rows} filters={filters} />
        <div className="history-toolbar">
          <output>
            {rows.length} {rows.length === 1 ? terms.journey : terms.journeys}
          </output>
          <Button disabled={!rows.length} onClick={download}>
            Exportar historial CSV
          </Button>
        </div>
        {groupHistory(rows, filters.group).map(([period, entries]) => (
          <section key={period}>
            <h2>{period}</h2>
            <HistoryRows
              rows={entries}
              onSelectGame={onSelectGame}
              onSelectJourney={(id, journey) =>
                setSelected(
                  entries.find(row => row.game.id === id && row.play.id === journey) ?? null
                )
              }
            />
          </section>
        ))}
        {!rows.length && <p>No hay resultados con estos filtros.</p>}
        {selected && (
          <HistoryJourneyModal
            row={selected}
            onClose={() => setSelected(null)}
            onOpenActivity={onSelectGame}
          />
        )}
      </Stack>
    </HistoryScope>
  );
}
