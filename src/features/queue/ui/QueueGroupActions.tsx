import { useState } from "react";
import type { QuestData, QueueItem } from "../../../shared/kernel/quest";
import { Button, CheckRow, Icon, Modal } from "../../../shared/ui";
export function QueueGroupActions({
  data,
  items,
  onMove,
}: {
  data: QuestData;
  items: QueueItem[];
  onMove(ids: string[], target: "start" | "end"): void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const active = new Set(data.missions.filter(m => m.status === "active").map(m => m.gameId));
  const eligible = items.filter(
    item => !item.pinned && item.state !== "active" && !active.has(item.gameId)
  );
  const ids = eligible.filter(item => selected.includes(item.gameId)).map(item => item.gameId);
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
          eyebrow="ORDEN MANUAL"
          title="Organizar selección"
          onClose={() => setOpen(false)}
        >
          <div className="queue-tool-panel">
            <p>
              Solo elementos visibles no fijados ni activos. El movimiento conserva el orden
              relativo, posiciones fijas y dependencias.
            </p>
            <Button onClick={() => setSelected(eligible.map(item => item.gameId))}>
              Seleccionar elegibles
            </Button>{" "}
            <Button onClick={() => setSelected([])}>Limpiar selección</Button>
            <div className="queue-selection-list">
              {eligible.map(item => (
                <CheckRow key={item.gameId}>
                  <input
                    type="checkbox"
                    checked={ids.includes(item.gameId)}
                    onChange={e =>
                      setSelected(current =>
                        e.target.checked
                          ? [...current, item.gameId]
                          : current.filter(id => id !== item.gameId)
                      )
                    }
                  />
                  {item.position}. {data.games.find(g => g.id === item.gameId)?.title}
                </CheckRow>
              ))}
            </div>
            <Button
              disabled={!ids.length}
              onClick={() => {
                onMove(ids, "start");
                setSelected([]);
              }}
            >
              Mover al principio
            </Button>{" "}
            <Button
              disabled={!ids.length}
              onClick={() => {
                onMove(ids, "end");
                setSelected([]);
              }}
            >
              Mover al final
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
