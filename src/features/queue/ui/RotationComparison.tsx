import { useState } from "react";
import { Icon, SegmentedControl, useReorderAnimation } from "../../../shared/ui";
import type { RotationCandidate } from "../domain/rotation";
import { compareRotationPlans } from "../domain/rotationComparison";
import { ComparisonPanel } from "./RotationSimulatorStyles";

export function RotationComparison({
  current,
  simulated,
}: {
  current: RotationCandidate[];
  simulated: RotationCandidate[];
}) {
  const [order, setOrder] = useState<"current" | "simulated">("simulated");
  const listRef = useReorderAnimation<HTMLOListElement>();
  const rows = compareRotationPlans(current, simulated, order);
  const entered = rows.filter(row => !row.current).length;
  const exited = rows.filter(row => !row.simulated).length;
  const moved = rows.filter(
    row => row.current && row.simulated && row.current.rank !== row.simulated.rank
  ).length;
  return (
    <ComparisonPanel aria-label="Comparación de rankings">
      <h3>Comparación de rankings</h3>
      <p className="sim-hint">Posición y puntos antes y después, en una sola lista.</p>
      <div className="comparison-stats">
        <span><strong>{moved}</strong> Cambios de posición</span>
        <span><strong>{entered}</strong> Entradas</span>
        <span><strong>{exited}</strong> Salidas</span>
      </div>
      <SegmentedControl
        label="Orden de comparación"
        value={order}
        options={[
          { value: "current", label: "Actual" },
          { value: "simulated", label: "Simulado" },
        ]}
        onChange={setOrder}
      />
      {rows.length === 0 && <p>No hay recomendaciones en ninguno de los rankings.</p>}
      <ol ref={listRef} className="comparison-list">
        {rows.map(row => {
          const movement =
            row.current && row.simulated ? row.current.rank - row.simulated.rank : 0;
          const delta =
            row.current && row.simulated
              ? Math.round((row.simulated.candidate.score - row.current.candidate.score) * 100) / 100
              : undefined;
          const signed = (value: number) => (value > 0 ? "+" : "") + value.toFixed(2);
          return (
            <li key={row.id} data-reorder-id={row.id}>
              <div className="comparison-title">
                <strong>{row.title}</strong>
                <span
                  className="comparison-movement"
                  data-tone={!row.current || movement > 0 ? "up" : !row.simulated || movement < 0 ? "down" : "neutral"}
                >
                  {!row.current ? "Entra" : !row.simulated ? "Sale" : movement === 0 ? "Igual" : (
                    <>
                      <Icon name={movement > 0 ? "up" : "down"} size={15} />
                      {movement > 0 ? "Sube " : "Baja "}{Math.abs(movement)}
                    </>
                  )}
                </span>
              </div>
              <div className="comparison-values">
                <div>
                  <small>Actual</small>
                  <span>{row.current ? "#" + row.current.rank : "Fuera del ranking"}</span>
                  {row.current && <strong>{row.current.candidate.score.toFixed(2)} pts</strong>}
                </div>
                <Icon name="right" size={16} />
                <div>
                  <small>Simulado</small>
                  <span>{row.simulated ? "#" + row.simulated.rank : "Fuera del ranking"}</span>
                  {row.simulated && <strong>{row.simulated.candidate.score.toFixed(2)} pts</strong>}
                </div>
                {delta !== undefined && (
                  <small className="comparison-delta">Δ {signed(delta)} pts</small>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="sim-hint">
        Entradas y salidas se refieren al ranking visible, no al catálogo. Un cambio de puntos no
        siempre implica un cambio de posición.
      </p>
    </ComparisonPanel>
  );
}
