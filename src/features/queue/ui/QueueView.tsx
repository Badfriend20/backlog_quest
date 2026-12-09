import { useReorderAnimation, useSessionViewState } from "../../../shared/ui";
import { useState } from "react";
import { QueueMoveButton } from "./QueueMoveButton";
import type { QuestData, QueueFilters, RotationWeights } from "../../../shared/kernel/quest";
import {
  Button,
  CardTopline,
  DependencyWarning,
  Icon,
  Modal,
  PriorityChip,
  PrioritySelectChip,
  ReorderControls,
  SegmentedControl,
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

export function QueueView({
  data,
  onActivate,
  onMove,
  onMovePosition,
  onMoveRecommendation,
  onChangePriority,
  onFiltersChange,
  onWeightsChange,
  onGroupMove,
}: {
  data: QuestData;
  onActivate: (gameId: string) => void;
  onMove: (gameId: string, direction: -1 | 1) => void;
  onMovePosition?: (gameId: string, position: number) => void;
  onMoveRecommendation: (gameId: string, target: RecommendationMoveTarget) => void;
  onChangePriority: (gameId: string, priority: string) => void;
  onFiltersChange?(filters: QueueFilters): void;
  onWeightsChange?(weights: RotationWeights): void;
  onGroupMove?(ids: string[], position: "start" | "end"): void;
}) {
  const [localFilters, setLocalFilters] = useState(() =>
    normalizeQueueFilters(data.preferences.queueFilters, !data.preferences.hidePrivateByDefault)
  );
  const filters = onFiltersChange
    ? normalizeQueueFilters(data.preferences.queueFilters, !data.preferences.hidePrivateByDefault)
    : localFilters;
  const changeFilters = onFiltersChange ?? setLocalFilters;
  const [dragging, setDragging] = useState<string | null>(null);
  const [mode, setMode] = useSessionViewState<"both" | "suggested" | "manual">(
    "queue:mode",
    "both"
  );
  const [helpOpen, setHelpOpen] = useState(false);
  const manualList = useReorderAnimation<HTMLElement>();
  const suggestedList = useReorderAnimation<HTMLOListElement>();
  const terms = useVocabulary();
  const items = filteredQueue(data, filters);
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / 60));
  const currentPage = Math.min(page, pages);
  const pageItems = items.slice((currentPage - 1) * 60, currentPage * 60);
  const games = new Map(data.games.map(game => [game.id, game]));
  const activeIds = new Set(data.missions.filter(m => m.status === "active").map(m => m.gameId));
  const rotationPlan = buildRotationPlan(data, {
    limit: data.preferences.queueDisplayCount,
    includePrivate: filters.showPrivate,
    eligibleIds: new Set(items.map(item => item.gameId)),
  });
  return (
    <QueueScope>
      <div className="queue-layout">
        <div className="queue-mode">
          <SegmentedControl<"both" | "suggested" | "manual">
            label="Vista de lista"
            value={mode}
            options={[
              { value: "both", label: "Ambas" },
              { value: "suggested", label: "Sugerida" },
              { value: "manual", label: "Manual" },
            ]}
            onChange={setMode}
          />
        </div>
        <QueueFiltersPanel
          data={data}
          filters={filters}
          onChange={next => {
            setPage(1);
            changeFilters(next);
          }}
        />
        <div className="queue-summary">
          <span>
            <strong>{items.length}</strong> {terms.activities}
          </span>
          <Button
            variant="text"
            size="compact"
            aria-label="Cómo funciona la lista"
            onClick={() => setHelpOpen(true)}
          >
            <Icon name="info" size={18} /> Ayuda
          </Button>
        </div>
        {helpOpen && (
          <Modal
            size="sheet"
            eyebrow="LISTA"
            title="Cómo funciona la lista"
            onClose={() => setHelpOpen(false)}
          >
            <div className="queue-help">
              <h3>Rotación sugerida</h3>
              <p>
                Orienta tu siguiente elección según la puntuación de cada actividad, sin cambiar el
                orden manual.
              </p>
              <h3>Orden manual</h3>
              <p>
                Contiene todo el catálogo. Puedes mover actividades sin perder las posiciones
                fijadas ni las dependencias.
              </p>
              <h3>Aplazar y terminar</h3>
              <p>
                Aplazar manda a la posición {data.preferences.deferPosition}; terminar reorganiza
                según tu intención de repetición.
              </p>
            </div>
          </Modal>
        )}
        {mode !== "manual" && (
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
                  onMove={onMoveRecommendation}
                />
              ))}
            </ol>
            {!rotationPlan.candidates.length && (
              <p className="rotation-empty">No hay actividades elegibles para recomendar ahora.</p>
            )}
          </section>
        )}
        {mode !== "suggested" && (
          <>
            <div className="queue-section-heading">
              <h2>
                Orden manual <small>{items.length}</small>
              </h2>
              {onGroupMove && (
                <QueueGroupActions
                  key={JSON.stringify(filters)}
                  items={items}
                  data={data}
                  onMove={onGroupMove}
                />
              )}
            </div>
            <section
              className="full-queue"
              aria-label="Actividades en orden manual"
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
                      <strong aria-label={`Posición ${item.position}`}>{item.position}</strong>
                      {onMovePosition && !item.pinned && (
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
                      <ReorderControls
                        upDisabled={item.pinned || item.position === 1}
                        downDisabled={item.pinned || item.position === data.queue.length}
                        onMoveUp={() => onMove(game.id, -1)}
                        onMoveDown={() => onMove(game.id, 1)}
                      />
                    </div>
                    <div className="queue-main">
                      <h3>{game.title}</h3>
                      <CardTopline>
                        <StatusChip tone={statusClass(queueLabel(data, item.state))}>
                          {queueLabel(data, item.state)}
                        </StatusChip>
                        <div className="queue-topline-actions">
                          {item.pinned && <PriorityChip>FIJO · {item.pinnedPosition}</PriorityChip>}
                          <PrioritySelectChip
                            value={game.priority}
                            options={data.catalogs.priorities}
                            onChange={priority => onChangePriority(game.id, priority)}
                          />
                        </div>
                      </CardTopline>
                      {(item.reason || game.notes) && <p>{item.reason || game.notes}</p>}
                      <small>
                        {item.preferredDevice || `${terms.resource} por elegir`}
                        {item.availableFrom
                          ? ` · Disponible ${formatDate(item.availableFrom)}`
                          : ""}
                      </small>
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
                      {active ? (
                        <span className="active-label">Misión activa</span>
                      ) : (
                        <Button
                          variant="primary"
                          size="compact"
                          disabled={game.archived}
                          onClick={() => onActivate(game.id)}
                        >
                          Activar misión
                        </Button>
                      )}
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
          </>
        )}
      </div>
    </QueueScope>
  );
}
