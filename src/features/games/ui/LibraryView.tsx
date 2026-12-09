import type { ActivityBulkPatch } from "../../../shared/kernel/activityTools";
import type { QuestData, SmartCollection } from "../../../shared/kernel/quest";
import { SegmentedControl, Stack } from "../../../shared/ui";
import { GamesScope } from "./GamesStyles";
import { SmartCollections } from "./SmartCollections";
import { LibraryResults } from "./LibraryResults";
import { LibraryFiltersPanel } from "./LibraryFiltersPanel";
import { useLibraryFilters } from "./useLibraryFilters";
export function LibraryView({
  data,
  onSelectGame,
  onCreateGame,
  onActivate,
  onChangePriority,
  onBulkEdit,
  onCollectionsChange,
}: {
  data: QuestData;
  onSelectGame: (id: string) => void;
  onCreateGame: () => void;
  onActivate: (id: string) => void;
  onChangePriority: (id: string, priority: string) => void;
  onCollectionsChange?(items: SmartCollection[]): void;
  onBulkEdit?: (ids: string[], patch: ActivityBulkPatch) => void;
}) {
  const filters = useLibraryFilters(data);
  const { filtered, layout, setLayout } = filters;
  const scope = JSON.stringify([
    filters.query,
    filters.status,
    filters.priority,
    filters.device,
    filters.channel,
    filters.favoriteOnly,
    filters.showArchived,
    filters.showPrivate,
    filters.tag,
    filters.content,
    filters.order,
  ]);
  return (
    <GamesScope>
      <Stack>
        <LibraryFiltersPanel data={data} filters={filters} />
        {onCollectionsChange && (
          <SmartCollections
            items={data.preferences.smartCollections ?? []}
            filters={filters.snapshot}
            onApply={filters.applyFilters}
            onChange={onCollectionsChange}
          />
        )}
        <div className="library-tools">
          <SegmentedControl<"grid" | "list">
            label="Distribución de colección"
            value={layout}
            options={[
              { value: "grid", label: "Cuadrícula" },
              { value: "list", label: "Lista" },
            ]}
            onChange={setLayout}
          />
        </div>
        <LibraryResults
          key={scope}
          data={data}
          filtered={filtered}
          layout={layout}
          onCreateGame={onCreateGame}
          onSelectGame={onSelectGame}
          onActivate={onActivate}
          onChangePriority={onChangePriority}
          onBulkEdit={onBulkEdit}
        />
      </Stack>
    </GamesScope>
  );
}
