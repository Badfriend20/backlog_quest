import { useState } from "react";
import type { QuestData, QueueFilters, RotationWeights } from "../../../shared/kernel/quest";
import {
  DEFAULT_ROTATION_WEIGHTS,
  normalizeRotationWeights,
  localDateKey,
} from "../../../shared/kernel/rotationPreferences";
import { Button, Icon, Modal } from "../../../shared/ui";
import { buildRotationPlan } from "../domain/rotation";
import { filteredQueue } from "../domain/queueFilters";
import { RotationWeightEditor } from "./RotationWeightEditor";
import { RotationComparison } from "./RotationComparison";
import { SimulatorPanel } from "./RotationSimulatorStyles";
export function RotationSimulator({
  data,
  filters,
  onSave,
}: {
  data: QuestData;
  filters: QueueFilters;
  onSave?(weights: RotationWeights): void;
}) {
  const [weights, setWeights] = useState(() =>
    normalizeRotationWeights(data.preferences.rotationWeights)
  );
  const [referenceDate, setReferenceDate] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const options = {
    referenceDate,
    includePrivate: filters.showPrivate,
    resourceId: filters.resource,
    channelId: filters.channel,
    eligibleIds: new Set(
      open ? filteredQueue(data, filters, localDateKey(referenceDate)).map(item => item.gameId) : []
    ),
    limit: data.preferences.queueDisplayCount,
  };
  const current = open ? buildRotationPlan(data, options) : null;
  const simulation = open ? buildRotationPlan(data, { ...options, weights }) : null;
  return (
    <>
      <Button
        size="compact"
        aria-label="Simular y ajustar rotación"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!open) {
            setWeights(normalizeRotationWeights(data.preferences.rotationWeights));
            setReferenceDate(new Date());
          }
          setOpen(!open);
        }}
      >
        <Icon name="settings" size={16} /> Simular
      </Button>
      {open && (
        <Modal
          size="sheet"
          eyebrow="ROTACIÓN"
          title="Simular y ajustar rotación"
          onClose={() => setOpen(false)}
        >
          <SimulatorPanel>
            <p className="sim-hint">
              Compara los pesos con los mismos juegos y condiciones de Lista. Solo Guardar pesos
              aplica los cambios.
            </p>
            <RotationWeightEditor
              weights={weights}
              savedWeights={normalizeRotationWeights(data.preferences.rotationWeights)}
              onChange={setWeights}
              onReset={() => setWeights({ ...DEFAULT_ROTATION_WEIGHTS })}
            />
            <RotationComparison
              current={current?.candidates ?? []}
              simulated={simulation?.candidates ?? []}
            />
            <div className="sim-actions">
              <Button
                onClick={() =>
                  setWeights(normalizeRotationWeights(data.preferences.rotationWeights))
                }
              >
                Descartar simulación
              </Button>
              {onSave && (
                <Button variant="primary" onClick={() => onSave(weights)}>
                  Guardar pesos
                </Button>
              )}
            </div>
          </SimulatorPanel>
        </Modal>
      )}
    </>
  );
}
