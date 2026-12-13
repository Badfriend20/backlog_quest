import type { QuestData } from "../../../shared/kernel/quest";
import { queueLabel, statusClass } from "../../../shared/kernel/questSelectors";
import { ROTATION_FACTORS, ROTATION_LABELS } from "../../../shared/kernel/rotationPreferences";
import { Button, Disclosure, EntityThumbnail, StatusChip } from "../../../shared/ui";
import type { RecommendationMoveTarget } from "../domain/recommendationMove";
import { explainRotationCandidate, type RotationCandidate } from "../domain/rotation";
import { RotationMoveMenu } from "./RotationMoveMenu";
import { RotationRecommendationRow } from "./RotationRecommendationStyles";

export function RotationRecommendationItem({
  data,
  candidate,
  suggestionPosition,
  onActivate,
  onMove,
  dashboard = false,
}: {
  data: QuestData;
  candidate: RotationCandidate;
  suggestionPosition: number;
  dashboard?: boolean;
  onActivate: (gameId: string) => void;
  onMove: (gameId: string, target: RecommendationMoveTarget) => void;
}) {
  const stateLabel = queueLabel(data, candidate.item.state);
  return (
    <RotationRecommendationRow $dashboard={dashboard} data-reorder-id={candidate.game.id}>
      <span className="rotation-number">{suggestionPosition}</span>
      <div className="rotation-copy">
        <StatusChip tone={statusClass(stateLabel)}>{stateLabel}</StatusChip>
        <strong>
          <EntityThumbnail src={candidate.game.cover} label={candidate.game.title} />
        </strong>
        <small>{candidate.item.preferredDevice || "Recurso por elegir"}</small>
        <p className="rotation-reason">{explainRotationCandidate(candidate)}</p>
        <Disclosure label="Puntuación" value={candidate.score.toFixed(2)} compact>
          <dl>
            {ROTATION_FACTORS.map(key => (
              <div key={key}>
                <dt>{ROTATION_LABELS[key]}</dt>
                <dd>
                  {(key === "activeDevicePenalty"
                    ? -candidate.breakdown[key]
                    : candidate.breakdown[key]
                  ).toFixed(2)}
                </dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      </div>
      <div className="rotation-actions">
        <Button
          variant={dashboard ? "ghost" : "primary"}
          size="compact"
          onClick={() => onActivate(candidate.game.id)}
        >
          Activar
        </Button>
        <RotationMoveMenu
          dashboard
          item={candidate.item}
          queueLength={data.queue.length}
          onMove={target => onMove(candidate.game.id, target)}
        />
      </div>
    </RotationRecommendationRow>
  );
}
