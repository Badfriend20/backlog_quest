import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../../backlog";
import type { WorkspaceSource } from "../../../shared/kernel/workspaces";
import { WorkspaceDuplicateModal } from "./WorkspaceDuplicateModal";
import { Button, FormGrid } from "../../../shared/ui";

export function WorkspaceManagement({
  data,
  storage,
  demoActive,
  onChange,
}: {
  data: QuestData;
  storage: BacklogStorage;
  demoActive: boolean;
  onChange(action: () => void): void;
}) {
  const [selected, setSelected] = useState(storage.activeWorkspace?.() ?? "default");
  const [duplicating, setDuplicating] = useState<WorkspaceSource | null>(null);
  const list = storage.workspaces?.() ?? [];
  const item = list.find(entry => entry.id === selected) ?? list[0];
  if (!item || !storage.duplicateWorkspace) return null;
  const protectedSpace = item.id === "default" || item.id === storage.activeWorkspace?.();
  const locked = demoActive || protectedSpace;
  return (
    <section className="settings-block">
      <h3>Administrar espacios</h3>
      <p>
        El principal y el activo están protegidos. Cambia a otro espacio antes de vaciar, archivar o
        eliminar. Los archivados conservan sus datos y se incluyen en el respaldo conjunto.
      </p>
      <FormGrid>
        <label>
          Espacio a administrar
          <select
            aria-label="Espacio a administrar"
            disabled={demoActive}
            value={item.id}
            onChange={event => setSelected(event.target.value)}
          >
            {list.map(entry => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
                {entry.archived ? " (archivado)" : ""}
              </option>
            ))}
          </select>
        </label>
        <Button
          disabled={demoActive || !storage.workspaceSource}
          onClick={() =>
            onChange(() => {
              const source = storage.workspaceSource?.(item.id, data);
              if (source) setDuplicating(source);
            })
          }
        >
          Duplicar espacio
        </Button>
        <Button
          disabled={locked}
          onClick={() => {
            if (!item.archived && !window.confirm(`¿Archivar "${item.name}"?`)) return;
            onChange(() => storage.setWorkspaceArchived?.(item.id, !item.archived));
          }}
        >
          {item.archived ? "Restaurar espacio" : "Archivar espacio"}
        </Button>
        <Button
          variant="danger"
          disabled={locked || item.archived}
          onClick={() => {
            if (window.confirm(`¿Vaciar "${item.name}"? Se conservará el respaldo anterior.`))
              onChange(() => storage.emptyWorkspace?.(item.id));
          }}
        >
          Vaciar espacio
        </Button>
        <Button
          variant="danger"
          disabled={locked || !item.archived}
          onClick={() => {
            if (
              window.confirm(
                `¿Eliminar definitivamente "${item.name}" y sus respaldos locales? Exporta antes si necesitas conservarlos.`
              )
            )
              onChange(() => {
                storage.deleteWorkspace?.(item.id);
                setSelected("default");
              });
          }}
        >
          Eliminar espacio
        </Button>
      </FormGrid>
      {duplicating && (
        <WorkspaceDuplicateModal
          source={duplicating}
          onClose={() => setDuplicating(null)}
          onConfirm={name => {
            storage.duplicateWorkspace?.(duplicating.id, name, data);
            onChange(() => {});
          }}
        />
      )}
    </section>
  );
}
