import { EntityThumbnail, Icon } from "../../../shared/ui";
import type { RotationComparisonRow } from "../domain/rotationComparison";

function movementLabel(row: RotationComparisonRow) {
  if (!row.current) return { tone: "up", label: "Entra" } as const;
  if (!row.simulated) return { tone: "down", label: "Sale" } as const;
  const movement = row.current.rank - row.simulated.rank;
  if (movement > 0) return { tone: "up", label: "Sube " + movement, icon: "up" } as const;
  if (movement < 0) return { tone: "down", label: "Baja " + -movement, icon: "down" } as const;
  return { tone: "neutral", label: "Igual" } as const;
}

function scoreChange(row: RotationComparisonRow) {
  if (!row.current || !row.simulated) return undefined;
  const delta =
    Math.round((row.simulated.candidate.score - row.current.candidate.score) * 100) / 100;
  return (delta > 0 ? "+" : "") + delta.toFixed(2);
}

export function RotationComparisonItem({ row }: { row: RotationComparisonRow }) {
  const movement = movementLabel(row);
  const delta = scoreChange(row);
  return (
    <li data-reorder-id={row.id}>
      <div className="comparison-title">
        <strong>
          <EntityThumbnail
            src={(row.current ?? row.simulated)?.candidate.game.cover}
            label={row.title}
            size="tiny"
          />
        </strong>
        <span className="comparison-movement" data-tone={movement.tone}>
          {movement.icon && <Icon name={movement.icon} size={15} />}
          {movement.label}
        </span>
      </div>
      <div className="comparison-values">
        <div>
          <small>Actual</small>
          <span>{row.current ? "#" + row.current.rank : "Fuera del ranking"}</span>
          {row.current && (
            <>
              <small>{row.current.candidate.deviceLabel ?? "Recurso por elegir"}</small>
              <strong>{row.current.candidate.score.toFixed(2)} pts</strong>
            </>
          )}
        </div>
        <Icon name="right" size={16} />
        <div>
          <small>Simulado</small>
          <span>{row.simulated ? "#" + row.simulated.rank : "Fuera del ranking"}</span>
          {row.simulated && (
            <>
              <small>{row.simulated.candidate.deviceLabel ?? "Recurso por elegir"}</small>
              <strong>{row.simulated.candidate.score.toFixed(2)} pts</strong>
            </>
          )}
        </div>
        {delta !== undefined && <small className="comparison-delta">Δ {delta} pts</small>}
      </div>
    </li>
  );
}
