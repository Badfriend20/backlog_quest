import { useState } from "react";
import type { QuestData, QueueItem } from "../../../shared/kernel/quest";
import { canAssignQueueDevice, type QueueDeviceEdit } from "../../../shared/kernel/queueDevices";
import { Button, CheckRow, FormGrid, Icon, Modal, SegmentedControl } from "../../../shared/ui";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import { AUTO_DEVICE, type QueueReviewOrder } from "../domain/queueReview";

type Action = "move" | "priority" | "device";

export function QueueGroupActions({
  data,
  items,
  onMove,
  onPriority,
  onDevices,
  reviewOrder,
  reviewDevice,
  onReview,
  onReviewOrder,
  onReviewDevice,
}: {
  data: QuestData;
  items: QueueItem[];
  onMove(ids: string[], target: "start" | "end"): void;
  onPriority?(ids: string[], priority: string): string | undefined;
  onDevices?(edits: QueueDeviceEdit[]): string | undefined;
  reviewOrder: QueueReviewOrder;
  reviewDevice: string;
  onReview: () => void;
  onReviewOrder: (order: QueueReviewOrder) => void;
  onReviewDevice: (deviceId: string) => void;
}) {
  const terms = useVocabulary();
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<Action>("move");
  const [priority, setPriority] = useState("");
  const [device, setDevice] = useState("");
  const [error, setError] = useState("");
  const active = new Set(data.missions.filter(m => m.status === "active").map(m => m.gameId));
  const games = new Map(data.games.map(game => [game.id, game]));
  const eligible =
    action === "move"
      ? items.filter(item => !item.pinned && item.state !== "active" && !active.has(item.gameId))
      : items;
  const ids = eligible.filter(item => selected.includes(item.gameId)).map(item => item.gameId);
  const compatible = ids.filter(id => {
    const game = games.get(id);
    return device === AUTO_DEVICE || Boolean(game && canAssignQueueDevice(data, game, device));
  });
  function apply(result: string | undefined) {
    if (result) setError(result);
    else {
      setError("");
      setSelected([]);
    }
  }
  return (
    <>
      <Button
        size="compact"
        aria-haspopup="dialog"
        aria-label="Organizar selección"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="queue" size={16} /> Organizar
      </Button>
      {open && (
        <Modal
          size="sheet"
          eyebrow="LISTA"
          title="Organizar selección"
          onClose={() => setOpen(false)}
        >
          <div className="queue-tool-panel">
            <FormGrid>
              <label>
                <span>Orden de revisión</span>
                <select
                  value={reviewOrder}
                  onChange={event => onReviewOrder(event.target.value as QueueReviewOrder)}
                >
                  <option value="manual">Posición manual</option>
                  <option value="title">Nombre A–Z</option>
                  <option value="priority">Prioridad</option>
                  <option value="device">{capitalizeTerm(terms.resource)} asignado</option>
                </select>
              </label>
              <label>
                <span>Asignación</span>
                <select
                  aria-label="Asignación"
                  value={reviewDevice}
                  onChange={event => onReviewDevice(event.target.value)}
                >
                  <option value="">Todas</option>
                  <option value={AUTO_DEVICE}>Automáticos</option>
                  {data.platforms.map(resource => (
                    <option key={resource.id} value={resource.id}>
                      {resource.name}
                    </option>
                  ))}
                </select>
              </label>
            </FormGrid>
            <Button
              fullWidth
              onClick={() => {
                setOpen(false);
                onReview();
              }}
            >
              Revisar lista
            </Button>
            <small>
              El orden de revisión no cambia las posiciones guardadas. Toca el número de una
              actividad en la lista para fijar o liberar su puesto.
            </small>
            <SegmentedControl<Action>
              label="Acción para la selección"
              value={action}
              options={[
                { value: "move", label: "Mover" },
                ...(onPriority ? [{ value: "priority" as const, label: "Prioridad" }] : []),
                ...(onDevices
                  ? [{ value: "device" as const, label: capitalizeTerm(terms.resource) }]
                  : []),
              ]}
              onChange={next => {
                setAction(next);
                setSelected([]);
                setError("");
              }}
            />
            <p>
              {action === "move"
                ? "Mover conserva las dependencias y excluye posiciones fijas y misiones activas."
                : "Aplica a los resultados seleccionados, sin cambiar el orden manual ni las partidas existentes."}
            </p>
            <Button size="compact" onClick={() => setSelected(eligible.map(item => item.gameId))}>
              {action === "move" ? "Seleccionar elegibles" : "Seleccionar resultados"}
            </Button>
            <Button size="compact" onClick={() => setSelected([])}>
              Limpiar selección
            </Button>
            <small>
              {ids.length} de {eligible.length} seleccionados
            </small>
            <div className="queue-selection-list">
              {eligible.map(item => (
                <CheckRow key={item.gameId}>
                  <input
                    type="checkbox"
                    checked={ids.includes(item.gameId)}
                    onChange={event =>
                      setSelected(current =>
                        event.target.checked
                          ? [...current, item.gameId]
                          : current.filter(id => id !== item.gameId)
                      )
                    }
                  />
                  {item.position}. {games.get(item.gameId)?.title}
                </CheckRow>
              ))}
            </div>
            {action === "move" && (
              <>
                <Button
                  disabled={!ids.length}
                  onClick={() => {
                    onMove(ids, "start");
                    setSelected([]);
                  }}
                >
                  Mover al principio
                </Button>
                <Button
                  disabled={!ids.length}
                  onClick={() => {
                    onMove(ids, "end");
                    setSelected([]);
                  }}
                >
                  Mover al final
                </Button>
              </>
            )}
            {action === "priority" && (
              <>
                <FormGrid>
                  <label className="wide-field">
                    <span>Nueva prioridad</span>
                    <select
                      aria-label="Nueva prioridad"
                      value={priority}
                      onChange={event => setPriority(event.target.value)}
                    >
                      <option value="">Elige prioridad</option>
                      {data.catalogs.priorities.map(entry => (
                        <option key={entry.id} value={entry.label}>
                          {entry.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </FormGrid>
                <Button
                  variant="primary"
                  fullWidth
                  disabled={!ids.length || !priority}
                  onClick={() => apply(onPriority?.(ids, priority))}
                >
                  Aplicar prioridad ({ids.length})
                </Button>
              </>
            )}
            {action === "device" && (
              <>
                <FormGrid>
                  <label className="wide-field">
                    <span>{capitalizeTerm(terms.resource)} para la selección</span>
                    <select
                      value={device}
                      onChange={event => {
                        setDevice(event.target.value);
                        setError("");
                      }}
                    >
                      <option value="">Elige una opción</option>
                      <option value={AUTO_DEVICE}>Automático (rotación)</option>
                      {data.platforms
                        .filter(resource => resource.active)
                        .map(resource => (
                          <option key={resource.id} value={resource.id}>
                            {resource.name}
                          </option>
                        ))}
                    </select>
                  </label>
                </FormGrid>
                {device && compatible.length !== ids.length && (
                  <>
                    <output>
                      {ids.length - compatible.length} sin copia vinculada compatible. Vincúlala
                      desde su tarjeta o conserva solo los compatibles.
                    </output>
                    <Button disabled={!compatible.length} onClick={() => setSelected(compatible)}>
                      Conservar compatibles ({compatible.length})
                    </Button>
                  </>
                )}
                <Button
                  variant="primary"
                  fullWidth
                  disabled={!ids.length || !device || compatible.length !== ids.length}
                  onClick={() =>
                    apply(
                      onDevices?.(
                        ids.map(gameId => ({
                          gameId,
                          selection:
                            device === AUTO_DEVICE
                              ? { mode: "auto" }
                              : { mode: "assigned", deviceId: device },
                        }))
                      )
                    )
                  }
                >
                  Aplicar asignación ({ids.length})
                </Button>
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        </Modal>
      )}
    </>
  );
}
