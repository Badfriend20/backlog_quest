import type { ExecutionContext } from "../../../shared/kernel/journeyModel";
import { queueAssignedContext, type QueueDeviceEdit } from "../../../shared/kernel/queueDevices";
import { useReorderAnimation } from "../../../shared/ui";
import { useState } from "react";
import type { QueueMode } from "./QueueModePicker";
import { QueueMoveButton } from "./QueueMoveButton";
import { QueuePositionControl } from "./QueuePositionControl";
import type { QuestData, QueueFilters, RotationWeights } from "../../../shared/kernel/quest";
import {
  Button,
  EntityThumbnail,
  CardTopline,
  DependencyWarning,
  PrioritySelectChip,
  ReorderControls,
  StatusChip,
} from "../../../shared/ui";
import {
  formatDate,
  queueLabel,
  statusClass,
  unresolvedDependencies,
} from "../../../shared/kernel/questSelectors";
import { dependencyLabel } from "../../../shared/kernel/privacy";
import { QueueScope } from "./QueueStyles";
import { normalizeQueueFilters } from "../../../shared/kernel/rotationPreferences";
import { filteredQueue } from "../domain/queueFilters";
import { QueueFiltersPanel } from "./QueueFiltersPanel";
import { QueueGroupActions } from "./QueueGroupActions";
import { RotationSimulator } from "./RotationSimulator";
import { useVocabulary } from "../../../shared/vocabulary";
import { buildRotationPlan } from "../domain/rotation";
import type { RecommendationMoveTarget } from "../domain/recommendationMove";
import { RotationRecommendationItem } from "./RotationRecommendationItem";
import { QueueDeviceButton } from "./QueueDeviceButton";
import { QueueDeviceEditor } from "./QueueDeviceEditor";
import { AUTO_DEVICE, reviewQueue, type QueueReviewOrder } from "../domain/queueReview";

export function QueueView({
  data,
  mode,
  onModeChange,
  onActivate,
  onMove,
  onMovePosition,
  onMoveRecommendation,
  onChangePriority,
  onFiltersChange,
  onWeightsChange,
  onGroupMove,
  onGroupPriority,
  onSetPinned,
  onAssignDevices,
}: {
  data: QuestData;
  mode: QueueMode;
  onModeChange?: (mode: QueueMode) => void;
  onActivate: (gameId: string, context?: ExecutionContext) => void;
  onMove: (gameId: string, direction: -1 | 1) => void;
  onMovePosition?: (gameId: string, position: number) => void;
  onMoveRecommendation: (gameId: string, target: RecommendationMoveTarget) => void;
  onChangePriority: (gameId: string, priority: string) => void;
  onFiltersChange?(filters: QueueFilters): void;
  onWeightsChange?(weights: RotationWeights): void;
  onGroupMove?(ids: string[], position: "start" | "end"): void;
  onSetPinned?(gameId: string, pinned: boolean): string | undefined;
  onGroupPriority?(ids: string[], priority: string): string | undefined;
  onAssignDevices?(edits: QueueDeviceEdit[]): string | undefined;
}) {
  const [localFilters, setLocalFilters] = useState(() =>
    normalizeQueueFilters(data.preferences.queueFilters, !data.preferences.hidePrivateByDefault)
  );
  const filters = onFiltersChange
    ? normalizeQueueFilters(data.preferences.queueFilters, !data.preferences.hidePrivateByDefault)
    : localFilters;
  const changeFilters = onFiltersChange ?? setLocalFilters;
  const [dragging, setDragging] = useState<string | null>(null);
  const manualList = useReorderAnimation<HTMLElement>();
  const suggestedList = useReorderAnimation<HTMLOListElement>();
  const terms = useVocabulary();
  const filteredItems = filteredQueue(data, filters);
  const [reviewOrder, setReviewOrder] = useState<QueueReviewOrder>("manual");
  const [reviewDevice, setReviewDevice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const reviewItems = reviewQueue(data, filteredItems, reviewOrder, reviewDevice);
  const items = mode === "manual" ? reviewItems : filteredItems;
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / 60));
  const currentPage = Math.min(page, pages);
  const pageItems = items.slice((currentPage - 1) * 60, currentPage * 60);
  const games = new Map(data.games.map(game => [game.id, game]));
  const activeIds = new Set(data.missions.filter(m => m.status === "active").map(m => m.gameId));
  const rotationPlan = buildRotationPlan(data, {
    limit: data.preferences.queueDisplayCount,
    includePrivate: filters.showPrivate,
    resourceId: filters.resource,
    channelId: filters.channel,
    eligibleIds: new Set(filteredItems.map(item => item.gameId)),
  });
  const editingGame = editingId ? games.get(editingId) : undefined;
  const editingItem = data.queue.find(item => item.gameId === editingId);
  const reviewLabel =
    reviewDevice === AUTO_DEVICE
      ? "Automáticos"
      : data.platforms.find(item => item.id === reviewDevice)?.name;
  return (
    <QueueScope>
      <div className="queue-layout">
        <div className="queue-summary">
          <span>
            <strong>{items.length}</strong> {terms.activities}
            {filters.query && <small> · «{filters.query}»</small>}
            {mode === "manual" && reviewDevice && <small> · {reviewLabel}</small>}
          </span>
          <div className="queue-summary-actions">
            {onGroupMove && (
              <QueueGroupActions
                key={JSON.stringify(filters)}
                items={reviewItems}
                data={data}
                onMove={onGroupMove}
                onPriority={onGroupPriority}
                onDevices={onAssignDevices}
                reviewOrder={reviewOrder}
                reviewDevice={reviewDevice}
                onReview={() => onModeChange?.("manual")}
                onReviewOrder={next => {
                  setReviewOrder(next);
                  setPage(1);
                }}
                onReviewDevice={next => {
                  setReviewDevice(next);
                  setPage(1);
                }}
              />
            )}
            <QueueFiltersPanel
              data={data}
              filters={filters}
              onChange={next => {
                setPage(1);
                changeFilters(next);
              }}
            />
          </div>
        </div>
        {mode === "suggested" && (
          <section aria-labelledby="rotation-heading">
            <div className="queue-section-heading">
              <h2 id="rotation-heading">
                Rotación sugerida <small>{rotationPlan.candidates.length}</small>
              </h2>
              <RotationSimulator data={data} filters={filters} onSave={onWeightsChange} />
            </div>
            <ol className="rotation-list" ref={suggestedList}>
              {rotationPlan.candidates.map((candidate, index) => (
                <RotationRecommendationItem
                  key={candidate.game.id}
                  data={data}
                  candidate={candidate}
                  suggestionPosition={index + 1}
                  onActivate={onActivate}
                  onChangePriority={onChangePriority}
                  onMove={onMoveRecommendation}
                  onEditDevice={onAssignDevices ? () => setEditingId(candidate.game.id) : undefined}
                />
              ))}
            </ol>
            {!rotationPlan.candidates.length && (
              <p className="rotation-empty">No hay actividades elegibles para recomendar ahora.</p>
            )}
          </section>
        )}
        {mode === "manual" && (
          <section className="queue-manual" aria-labelledby="manual-heading">
            <div className="queue-section-heading">
              <h2 id="manual-heading">
                {reviewOrder === "manual"
                  ? "Orden manual"
                  : { title: "Por nombre", priority: "Por prioridad", device: "Por asignación" }[
                      reviewOrder
                    ]}{" "}
                <small>{items.length}</small>
              </h2>
              {reviewOrder !== "manual" && (
                <Button
                  size="compact"
                  onClick={() => {
                    setReviewOrder("manual");
                    setPage(1);
                  }}
                >
                  Volver a orden manual
                </Button>
              )}
              {reviewDevice && (
                <Button
                  size="compact"
                  onClick={() => {
                    setReviewDevice("");
                    setPage(1);
                  }}
                >
                  Todas las asignaciones
                </Button>
              )}
            </div>
            <section
              className="full-queue"
              aria-label={
                reviewOrder === "manual"
                  ? "Actividades en orden manual"
                  : "Actividades en orden de revisión"
              }
              ref={manualList}
            >
              {pageItems.map(item => {
                const game = games.get(item.gameId);
                if (!game) return null;
                const blockers = unresolvedDependencies(data, game);
                const active = activeIds.has(game.id);
                return (
                  <article className="queue-row" key={game.id} data-reorder-id={game.id}>
                    <div className="queue-position">
                      <QueuePositionControl
                        item={item}
                        title={game.title}
                        onSetPinned={onSetPinned}
                      />
                      {reviewOrder === "manual" && onMovePosition && !item.pinned && (
                        <QueueMoveButton
                          title={game.title}
                          gameId={game.id}
                          position={item.position}
                          max={data.queue.length}
                          dragging={dragging}
                          setDragging={setDragging}
                          onMove={onMovePosition}
                        />
                      )}
                      {reviewOrder === "manual" && (
                        <ReorderControls
                          upDisabled={item.pinned || item.position === 1}
                          downDisabled={item.pinned || item.position === data.queue.length}
                          onMoveUp={() => onMove(game.id, -1)}
                          onMoveDown={() => onMove(game.id, 1)}
                        />
                      )}
                    </div>
                    <div className="queue-main">
                      <h3>
                        <EntityThumbnail src={game.cover} label={game.title} />
                      </h3>
                      <CardTopline>
                        <StatusChip tone={statusClass(queueLabel(data, item.state))}>
                          {queueLabel(data, item.state)}
                        </StatusChip>
                        <PrioritySelectChip
                          value={game.priority}
                          options={data.catalogs.priorities}
                          onChange={priority => onChangePriority(game.id, priority)}
                        />
                      </CardTopline>
                      {(item.reason || game.notes) && <p>{item.reason || game.notes}</p>}
                      {onAssignDevices ? (
                        <QueueDeviceButton
                          data={data}
                          game={game}
                          item={item}
                          onEdit={() => setEditingId(game.id)}
                        />
                      ) : (
                        <small>{item.preferredDevice || `${terms.resource} por elegir`}</small>
                      )}
                      {item.availableFrom && (
                        <small> · Disponible {formatDate(item.availableFrom)}</small>
                      )}
                      {blockers.length > 0 && (
                        <DependencyWarning className="queue-dependency">
                          Antes conviene:{" "}
                          {blockers
                            .map(blocker => dependencyLabel(blocker, filters.showPrivate))
                            .join(", ")}
                        </DependencyWarning>
                      )}
                    </div>
                    <div className="queue-actions">
                      {active && <span className="active-label">Misión activa</span>}
                      <Button
                        variant="primary"
                        size="compact"
                        disabled={game.archived}
                        onClick={() => onActivate(game.id, queueAssignedContext(data, game, item))}
                      >
                        Gestionar {terms.journeys}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </section>
            {!pageItems.length && (
              <p className="rotation-empty">No hay actividades que coincidan con los filtros.</p>
            )}
            {pages > 1 && (
              <nav aria-label="Páginas de lista" className="queue-toolbar">
                <Button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                  Anterior
                </Button>
                <span>
                  Página {currentPage} de {pages}
                </span>
                <Button disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>
                  Siguiente
                </Button>
              </nav>
            )}
          </section>
        )}
      </div>
      {editingGame && editingItem && onAssignDevices && (
        <QueueDeviceEditor
          key={editingGame.id}
          data={data}
          game={editingGame}
          item={editingItem}
          onClose={() => setEditingId(null)}
          onSave={onAssignDevices}
        />
      )}
    </QueueScope>
  );
}
