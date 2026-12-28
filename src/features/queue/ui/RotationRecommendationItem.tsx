import type { ExecutionContext } from "../../../shared/kernel/journeyModel";
import type { QuestData } from "../../../shared/kernel/quest";
import { formatDate, queueLabel, statusClass } from "../../../shared/kernel/questSelectors";
import { ROTATION_FACTORS, ROTATION_LABELS } from "../../../shared/kernel/rotationPreferences";
import {
  Button,
  CardTopline,
  Disclosure,
  EntityThumbnail,
  PrioritySelectChip,
  StatusChip,
} from "../../../shared/ui";
import type { RecommendationMoveTarget } from "../domain/recommendationMove";
import { explainRotationCandidate, type RotationCandidate } from "../domain/rotation";
import { RotationMoveMenu } from "./RotationMoveMenu";
import { QueueDeviceButton } from "./QueueDeviceButton";
import { RotationRecommendationRow } from "./RotationRecommendationStyles";

export function RotationRecommendationItem({
  data,
  candidate,
  suggestionPosition,
  onActivate,
  onChangePriority,
  onMove,
  onEditDevice,
  dashboard = false,
}: {
  data: QuestData;
  candidate: RotationCandidate;
  suggestionPosition: number;
  dashboard?: boolean;
  onActivate: (gameId: string, context: ExecutionContext) => void;
  onChangePriority: (gameId: string, priority: string) => void;
  onMove: (gameId: string, target: RecommendationMoveTarget) => void;
  onEditDevice?: () => void;
}) {
  const stateLabel = queueLabel(data, candidate.item.state);
  return (
    <RotationRecommendationRow $dashboard={dashboard} data-reorder-id={candidate.game.id}>
      <span className="rotation-number">{suggestionPosition}</span>
      <div className="rotation-copy">
        <CardTopline className="rotation-topline">
          <StatusChip tone={statusClass(stateLabel)}>{stateLabel}</StatusChip>
          <PrioritySelectChip
            value={candidate.game.priority}
            options={data.catalogs.priorities}
            onChange={priority => onChangePriority(candidate.game.id, priority)}
          />
        </CardTopline>
        <strong>
          <EntityThumbnail src={candidate.game.cover} label={candidate.game.title} />
        </strong>
        {onEditDevice ? (
          <QueueDeviceButton
            data={data}
            game={candidate.game}
            item={candidate.item}
            suggested={candidate.deviceLabel}
            onEdit={onEditDevice}
          />
        ) : (
          <small>
            {candidate.item.deviceFixed ? "Asignado · " : ""}
            {candidate.deviceLabel || "Recurso por elegir"}
            {candidate.copyId && candidate.game.copies.length > 1
              ? ` · ${candidate.game.copies.find(copy => copy.id === candidate.copyId)?.library ?? ""}`
              : ""}
          </small>
        )}
        {onEditDevice && candidate.copyId && candidate.game.copies.length > 1 && (
          <small>{candidate.game.copies.find(copy => copy.id === candidate.copyId)?.library}</small>
        )}
        {candidate.deviceId && (
          <small>
            {candidate.lastUsedOn
              ? `Último uso registrado: ${formatDate(candidate.lastUsedOn)}`
              : "Sin uso registrado"}
          </small>
        )}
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
          onClick={() =>
            onActivate(candidate.game.id, {
              accessId: candidate.copyId,
              resourceId: candidate.deviceId,
            })
          }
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
