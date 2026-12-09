import type { ActivityBulkPatch } from "../../../shared/kernel/activityTools";
import type { QuestData, SmartCollection } from "../../../shared/kernel/quest";
import { Button, Icon, Modal, SegmentedControl } from "../../../shared/ui";
import { useState } from "react";
import { LibraryScope } from "./LibraryStyles";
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
  const [collectionsOpen, setCollectionsOpen] = useState(false);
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
    <LibraryScope>
      <div className="library-layout">
        <div className="library-view-tools">
          <LibraryFiltersPanel data={data} filters={filters} />
          {onCollectionsChange && (
            <Button
              size="compact"
              aria-label="Colecciones inteligentes"
              aria-haspopup="dialog"
              onClick={() => setCollectionsOpen(true)}
            >
              <Icon name="collections" size={16} /> Colecciones
              {Boolean(data.preferences.smartCollections?.length) && (
                <span className="collection-count">
                  {data.preferences.smartCollections?.length}
                </span>
              )}
            </Button>
          )}
          <SegmentedControl<"grid" | "list">
            label="Distribución de colección"
            value={layout}
            options={[
              { value: "grid", label: "Cuadrícula", icon: "library" },
              { value: "list", label: "Lista", icon: "queue" },
            ]}
            onChange={setLayout}
          />
        </div>
        {collectionsOpen && onCollectionsChange && (
          <Modal
            size="sheet"
            eyebrow="BIBLIOTECA"
            title="Colecciones inteligentes"
            onClose={() => setCollectionsOpen(false)}
          >
            <SmartCollections
              items={data.preferences.smartCollections ?? []}
              filters={filters.snapshot}
              onApply={filters.applyFilters}
              onChange={onCollectionsChange}
            />
            <Button fullWidth variant="primary" onClick={() => window.history.back()}>
              Listo
            </Button>
          </Modal>
        )}
        <LibraryResults
          key={scope}
          data={data}
          filtered={filtered}
          query={filters.query}
          layout={layout}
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
