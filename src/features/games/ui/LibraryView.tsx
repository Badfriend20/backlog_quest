import type { ActivityBulkPatch } from "../../../shared/kernel/activityTools";
import type { QuestData } from "../../../shared/kernel/quest";
import { LibraryScope } from "./LibraryStyles";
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
  layout,
  selectionRequest,
}: {
  data: QuestData;
  onSelectGame: (id: string) => void;
  onCreateGame: () => void;
  onActivate: (id: string) => void;
  onChangePriority: (id: string, priority: string) => void;
  layout: "grid" | "list";
  selectionRequest: number;
  onBulkEdit?: (ids: string[], patch: ActivityBulkPatch) => void;
}) {
  const filters = useLibraryFilters(data);
  const { filtered } = filters;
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
    <LibraryScope>
      <div className="library-layout">
        <LibraryResults
          scope={scope}
          data={data}
          filtered={filtered}
          query={filters.query}
          layout={layout}
          selectionRequest={selectionRequest}
          filtersControl={<LibraryFiltersPanel data={data} filters={filters} />}
          onCreateGame={onCreateGame}
          onSelectGame={onSelectGame}
          onActivate={onActivate}
          onChangePriority={onChangePriority}
          onBulkEdit={onBulkEdit}
        />
      </div>
    </LibraryScope>
  );
}
