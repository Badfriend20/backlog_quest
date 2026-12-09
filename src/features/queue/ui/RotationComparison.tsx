import { useState } from "react";
import { SegmentedControl, useReorderAnimation } from "../../../shared/ui";
import type { RotationCandidate } from "../domain/rotation";
import { compareRotationPlans } from "../domain/rotationComparison";
import { RotationComparisonItem } from "./RotationComparisonItem";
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
        <span>
          <strong>{moved}</strong> Cambios de posición
        </span>
        <span>
          <strong>{entered}</strong> Entradas
        </span>
        <span>
          <strong>{exited}</strong> Salidas
        </span>
      </div>
      <SegmentedControl<"current" | "simulated">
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
        {rows.map(row => (
          <RotationComparisonItem key={row.id} row={row} />
        ))}
      </ol>
      <p className="sim-hint">
        Entradas y salidas se refieren al ranking visible, no al catálogo. Un cambio de puntos no
        siempre implica un cambio de posición.
      </p>
    </ComparisonPanel>
  );
}
