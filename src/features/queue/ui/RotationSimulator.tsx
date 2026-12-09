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
import { QueueFiltersPanel } from "./QueueFiltersPanel";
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
  const [date, setDate] = useState(localDateKey);
  const [temporary, setTemporary] = useState(filters);
  const [open, setOpen] = useState(false);
  const plan = (reference: Date, selected: QueueFilters, weights?: RotationWeights) =>
    buildRotationPlan(data, {
      referenceDate: reference,
      weights,
      includePrivate: selected.showPrivate,
      eligibleIds: new Set(
        filteredQueue(data, selected, localDateKey(reference)).map(item => item.gameId)
      ),
      limit: data.preferences.queueDisplayCount,
    });
  const current = open ? plan(new Date(), filters) : null;
  const simulation = open
    ? plan(new Date((date || localDateKey()) + "T23:59:59"), temporary, weights)
    : null;
  return (
    <>
      <Button
        size="compact"
        aria-label="Simular y ajustar rotación"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!open) {
            setTemporary(filters);
            setWeights(normalizeRotationWeights(data.preferences.rotationWeights));
            setDate(localDateKey());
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
              Explora cambios sin alterar tu lista. Solo Guardar pesos aplica los multiplicadores;
              la fecha y los filtros son temporales.
            </p>
            <RotationWeightEditor
              weights={weights}
              onChange={setWeights}
              onReset={() => setWeights({ ...DEFAULT_ROTATION_WEIGHTS })}
            />
            <label className="sim-date">
              Fecha de simulación
              <input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </label>
            <p className="sim-hint">
              La fecha proyecta disponibilidad y deuda al final del día con el historial actual;
              no predice futuras terminaciones.
            </p>
            <div className="sim-filters">
              <h3>Filtros temporales</h3>
              <QueueFiltersPanel
                data={data}
                filters={temporary}
                onChange={setTemporary}
                searchInPanel={false}
              />
            </div>
            <RotationComparison
              current={current?.candidates ?? []}
              simulated={simulation?.candidates ?? []}
            />
            <div className="sim-actions">
              <Button
                onClick={() => {
                  setTemporary(filters);
                  setDate(localDateKey());
                  setWeights(normalizeRotationWeights(data.preferences.rotationWeights));
                }}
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
