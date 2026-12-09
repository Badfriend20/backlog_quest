import { useState } from "react";
import type { QuestData, QueueFilters, RotationWeights } from "../../../shared/kernel/quest";
import {
  DEFAULT_ROTATION_WEIGHTS,
  normalizeRotationWeights,
  ROTATION_FACTORS,
  ROTATION_LABELS,
  localDateKey,
} from "../../../shared/kernel/rotationPreferences";
import { Button, FormGrid, Icon, Modal } from "../../../shared/ui";
import { buildRotationPlan } from "../domain/rotation";
import { filteredQueue } from "../domain/queueFilters";
import { QueueFiltersPanel } from "./QueueFiltersPanel";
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
  const previousRanks = new Map(
    current?.candidates.map((item, index) => [item.game.id, index + 1])
  );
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
          <div className="queue-tool-panel">
            <p>
              Multiplicadores de 0 a 3. 1 conserva la puntuación original. La simulación no modifica
              la lista ni las preferencias hasta guardar pesos. La fecha proyecta disponibilidad y
              deuda con el historial actual, no predice futuras terminaciones.
            </p>
            <FormGrid>
              {ROTATION_FACTORS.map(key => (
                <label key={key}>
                  {ROTATION_LABELS[key]}
                  <input
                    type="number"
                    min="0"
                    max="3"
                    step="0.1"
                    value={weights[key]}
                    onChange={e =>
                      setWeights(
                        normalizeRotationWeights({ ...weights, [key]: Number(e.target.value) })
                      )
                    }
                  />
                </label>
              ))}
              <label>
                Fecha de simulación
                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </label>
            </FormGrid>
            <Button onClick={() => setWeights({ ...DEFAULT_ROTATION_WEIGHTS })}>
              Restablecer pesos
            </Button>{" "}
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
            <h3>Filtros temporales de simulación</h3>
            <QueueFiltersPanel
              data={data}
              filters={temporary}
              onChange={setTemporary}
              searchInPanel={false}
            />
            <FormGrid>
              <section>
                <h3>Ranking actual</h3>
                <ol>
                  {current?.candidates.map(c => (
                    <li key={c.game.id}>
                      {c.game.title} · {c.score.toFixed(2)}
                    </li>
                  ))}
                </ol>
              </section>
              <section>
                <h3>Ranking simulado</h3>
                <ol>
                  {simulation?.candidates.map(c => (
                    <li key={c.game.id}>
                      {c.game.title} · {c.score.toFixed(2)} ·{" "}
                      {previousRanks.has(c.game.id)
                        ? `Antes #${previousRanks.get(c.game.id)}`
                        : "Nueva entrada"}
                    </li>
                  ))}
                </ol>
              </section>
            </FormGrid>
          </div>
        </Modal>
      )}
    </>
  );
}
