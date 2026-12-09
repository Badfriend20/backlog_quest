import { useSessionViewState } from "../../../shared/ui";
import { useState } from "react";
import { QueueMoveButton } from "./QueueMoveButton";
import type { QuestData, QueueFilters, RotationWeights } from "../../../shared/kernel/quest";
import {
  Button,
  Callout,
  CardTopline,
  DependencyWarning,
  Eyebrow,
  PriorityChip,
  PrioritySelectChip,
  ReorderControls,
  SectionHeading,
  Stack,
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
      <Stack>
        <div className="queue-toolbar" aria-label="Vista de lista">
          <Button
            aria-pressed={mode === "both"}
            variant={mode === "both" ? "primary" : "ghost"}
            onClick={() => setMode("both")}
          >
            Ambas
          </Button>
          <Button
            aria-pressed={mode === "suggested"}
            variant={mode === "suggested" ? "primary" : "ghost"}
            onClick={() => setMode("suggested")}
          >
            Sugerida
          </Button>
          <Button
            aria-pressed={mode === "manual"}
            variant={mode === "manual" ? "primary" : "ghost"}
            onClick={() => setMode("manual")}
          >
            Manual
          </Button>
        </div>
        <Callout>
          <strong>La lista contiene todo el catálogo</strong>
          <p>
            La rotación sugerida orienta la siguiente elección sin cambiar tu orden manual. Aplazar
            manda a la posición {data.preferences.deferPosition}; terminar reorganiza según tu
            intención de repetición.
          </p>
        </Callout>
        <QueueFiltersPanel
          data={data}
          filters={filters}
          onChange={next => {
            setPage(1);
            changeFilters(next);
          }}
        />
        <p>
          {items.length} {terms.activities}
        </p>
        {mode !== "manual" && (
          <RotationSimulator data={data} filters={filters} onSave={onWeightsChange} />
        )}
        {mode !== "manual" && (
          <section aria-labelledby="rotation-heading">
            <SectionHeading>
              <div>
                <Eyebrow>RECOMENDACIÓN DINÁMICA</Eyebrow>
                <h2 id="rotation-heading">Rotación sugerida</h2>
              </div>
            </SectionHeading>
            <ol className="rotation-list">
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
            <SectionHeading>
              <div>
                <Eyebrow>INTENCIÓN PERSISTIDA</Eyebrow>
                <h2>Orden manual</h2>
              </div>
            </SectionHeading>
            {onGroupMove && (
              <QueueGroupActions
                key={JSON.stringify(filters)}
                items={items}
                data={data}
                onMove={onGroupMove}
              />
            )}
            <section className="full-queue">
              {pageItems.map(item => {
                const game = games.get(item.gameId);
                if (!game) return null;
                const blockers = unresolvedDependencies(data, game);
                const active = activeIds.has(game.id);
                return (
                  <article className="queue-row" key={game.id}>
                    <div className="queue-position">
                      <strong>{item.position}</strong>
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
                      <h3>{game.title}</h3>
                      <p>{item.reason || game.notes || "Sin motivo registrado."}</p>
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
      </Stack>
    </QueueScope>
  );
}
