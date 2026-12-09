import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import type { ActivityBulkPatch } from "../../../shared/kernel/activityTools";
import { Button, CardSurface, Icon, Modal } from "../../../shared/ui";
type Props = {
  data: QuestData;
  visibleIds: string[];
  selection: string[] | null;
  setSelection(value: string[] | null): void;
  onApply(ids: string[], patch: ActivityBulkPatch): void;
};
export function BulkActivityActions({ data, visibleIds, selection, setSelection, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [priority, setPriority] = useState("");
  const [tag, setTag] = useState("");
  if (selection === null)
    return (
      <Button size="compact" onClick={() => setSelection([])}>
        <Icon name="check" size={16} /> Edición múltiple
      </Button>
    );
  const active = data.missions.some(m => m.status === "active" && selection.includes(m.gameId));
  function apply(patch: ActivityBulkPatch) {
    onApply(selection!, patch);
    setOpen(false);
    setSelection(null);
  }
  return (
    <CardSurface>
      <p className="library-selection-count">{selection.length} seleccionados</p>
      <div className="library-tools">
        <Button onClick={() => setSelection(visibleIds)}>Seleccionar página</Button>
        <Button onClick={() => setSelection(null)}>Cancelar selección</Button>
        <Button variant="primary" disabled={!selection.length} onClick={() => setOpen(true)}>
          Editar selección
        </Button>
      </div>
      {open && (
        <Modal
          size="sheet"
          eyebrow="BIBLIOTECA"
          title="Editar selección"
          onClose={() => setOpen(false)}
        >
          <div className="bulk-edit-panel">
            <p>{selection.length} seleccionados</p>
            <Button disabled={!selection.length} onClick={() => apply({ favorite: true })}>
              Marcar favoritos
            </Button>
            <Button disabled={!selection.length} onClick={() => apply({ favorite: false })}>
              Quitar favoritos
            </Button>
            <Button
              disabled={!selection.length || active}
              onClick={() => apply({ archived: true })}
            >
              Archivar
            </Button>
            <Button disabled={!selection.length} onClick={() => apply({ archived: false })}>
              Restaurar
            </Button>
            <label>
              Prioridad
              <select value={priority} onChange={e => setPriority(e.target.value)}>
                <option value="">Elegir</option>
                {data.catalogs.priorities.map(p => (
                  <option key={p.id}>{p.label}</option>
                ))}
              </select>
            </label>
            <Button disabled={!selection.length || !priority} onClick={() => apply({ priority })}>
              Aplicar prioridad
            </Button>
            <label>
              Etiqueta
              <input value={tag} onChange={e => setTag(e.target.value)} />
            </label>
            <Button disabled={!selection.length || !tag.trim()} onClick={() => apply({ tag })}>
              Agregar etiqueta
            </Button>
            {active && <p>Las actividades con misiones activas no pueden archivarse.</p>}
          </div>
        </Modal>
      )}
    </CardSurface>
  );
}
