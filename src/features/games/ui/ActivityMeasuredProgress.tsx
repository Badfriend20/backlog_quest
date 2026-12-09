import { useState } from "react";
import type { Activity } from "../../../shared/kernel/quest";
import { Button, CardSurface, FormGrid } from "../../../shared/ui";

export function ActivityMeasuredProgress({
  game,
  onSave,
}: {
  game: Activity;
  onSave(game: Activity): void;
}) {
  const [unit, setUnit] = useState(game.measuredProgress?.unit ?? "");
  const [current, setCurrent] = useState(String(game.measuredProgress?.current ?? ""));
  const [target, setTarget] = useState(String(game.measuredProgress?.target ?? ""));
  const valid = (value: string, minimum: number) =>
    value === "" || (Number.isFinite(Number(value)) && Number(value) >= minimum);
  const progress = game.measuredProgress;
  return (
    <CardSurface>
      <h3>Progreso cuantificable</h3>
      <p>Registra una unidad propia, sin modificar el historial ni inferir avances.</p>
      {progress && (
        <p>
          {progress.current ?? "Sin registro"} / {progress.target ?? "Sin meta"} {progress.unit}
        </p>
      )}
      <FormGrid>
        <label>
          Unidad de progreso
          <input
            value={unit}
            onChange={event => setUnit(event.target.value)}
            placeholder="Páginas"
          />
        </label>
        <label>
          Valor actual
          <input
            type="number"
            min="0"
            step="any"
            value={current}
            onChange={event => setCurrent(event.target.value)}
          />
        </label>
        <label>
          Meta de progreso
          <input
            type="number"
            min="0"
            step="any"
            value={target}
            onChange={event => setTarget(event.target.value)}
          />
        </label>
        <Button
          disabled={!unit.trim() || !valid(current, 0) || !valid(target, Number.MIN_VALUE)}
          onClick={() =>
            onSave({
              ...game,
              measuredProgress: {
                unit: unit.trim(),
                current: current === "" ? undefined : Number(current),
                target: target === "" ? undefined : Number(target),
              },
            })
          }
        >
          Guardar progreso
        </Button>
        {progress && (
          <Button
            onClick={() => {
              if (!window.confirm("¿Quitar el progreso cuantificable?")) return;
              onSave({ ...game, measuredProgress: undefined });
              setUnit("");
              setCurrent("");
              setTarget("");
            }}
          >
            Quitar progreso
          </Button>
        )}
      </FormGrid>
    </CardSurface>
  );
}
