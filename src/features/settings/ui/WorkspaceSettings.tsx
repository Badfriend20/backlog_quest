import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../../backlog";
import { Button, Eyebrow } from "../../../shared/ui";
import { SettingsCard } from "./SettingsStyles";
import type { WorkspaceSource } from "../../../shared/kernel/workspaces";
import { WorkspaceCreateModal } from "./WorkspaceCreateModal";
import { WorkspaceManagement } from "./WorkspaceManagement";

export function WorkspaceSettings({
  data,
  storage,
  demoActive,
}: {
  data: QuestData;
  storage: BacklogStorage;
  demoActive: boolean;
}) {
  const [creating, setCreating] = useState<WorkspaceSource | null>(null);
  const [error, setError] = useState("");
  const [rename, setRename] = useState("");
  const [message, setMessage] = useState("");
  const [, refresh] = useState(0);
  if (!storage.workspaces || !storage.activeWorkspace) return null;
  function run(action: () => void) {
    try {
      action();
      refresh(value => value + 1);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo cambiar de espacio.");
    }
  }
  return (
    <SettingsCard>
      <Eyebrow>ESPACIOS LOCALES</Eyebrow>
      <h2>Espacios independientes</h2>
      <p>
        Cada espacio tiene sus propias actividades, historial, lista y configuración. Crea uno vacío
        o selecciona qué catálogos reutilizar.
      </p>
      {demoActive && <p>Sal de la demostración para cambiar de espacio.</p>}
      <label>
        Espacio activo
        <select
          disabled={demoActive}
          value={storage.activeWorkspace()}
          onChange={event => {
            const id = event.target.value;
            run(() => storage.switchWorkspace?.(id, data));
          }}
        >
          {storage
            .workspaces()
            .filter(item => !item.archived)
            .map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
        </select>
      </label>
      {storage.workspaceSource && storage.createWorkspace && (
        <Button
          variant="primary"
          disabled={demoActive}
          onClick={() =>
            run(() => {
              const source = storage.workspaceSource?.(
                storage.activeWorkspace?.() ?? "default",
                data
              );
              if (source) setCreating(source);
            })
          }
        >
          Nuevo espacio
        </Button>
      )}
      {creating && (
        <WorkspaceCreateModal
          data={data}
          storage={storage}
          initialSource={creating}
          onClose={() => {
            setCreating(null);
            refresh(value => value + 1);
          }}
        />
      )}
      <label>
        Renombrar espacio activo
        <input maxLength={60} value={rename} onChange={event => setRename(event.target.value)} />
      </label>
      <Button
        disabled={demoActive || !rename.trim()}
        onClick={() =>
          run(() => {
            storage.renameWorkspace?.(storage.activeWorkspace?.() ?? "default", rename);
            setRename("");
          })
        }
      >
        Guardar nombre
      </Button>
      <WorkspaceManagement data={data} storage={storage} demoActive={demoActive} onChange={run} />
      <Button disabled={demoActive} onClick={() => run(() => storage.exportWorkspaces?.(data))}>
        Exportar todos los espacios
      </Button>
      {storage.exportStoredWorkspaces && (
        <Button onClick={() => run(() => storage.exportStoredWorkspaces?.())}>
          Exportar espacios guardados sin guardar cambios
        </Button>
      )}
      <p>El conjunto incluye datos privados, espacios archivados y respaldos locales.</p>
      <label>
        Importar conjunto como espacios nuevos
        <input
          type="file"
          accept=".json,application/json"
          disabled={demoActive}
          onChange={async event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            try {
              const count = storage.importWorkspaces?.(await file.text()) ?? 0;
              refresh(value => value + 1);
              setMessage(`${count} espacios importados sin reemplazar los actuales.`);
              setError("");
            } catch (reason) {
              setError(reason instanceof Error ? reason.message : "No se pudo importar.");
            }
          }}
        />
      </label>
      <output>{message}</output>
      {error && <p role="alert">{error}</p>}
    </SettingsCard>
  );
}
