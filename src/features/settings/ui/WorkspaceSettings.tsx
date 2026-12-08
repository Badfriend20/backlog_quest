import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../../backlog";
import { Button, Eyebrow } from "../../../shared/ui";
import { SettingsCard } from "./SettingsStyles";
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
  const [name, setName] = useState("");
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
        Cada espacio tiene sus propias actividades, historial, lista y configuración. Los nuevos
        espacios copian los catálogos actuales, sin copiar actividades ni historial.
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
      <label>
        Nuevo espacio
        <input maxLength={60} value={name} onChange={event => setName(event.target.value)} />
      </label>
      <Button
        disabled={demoActive || !name.trim()}
        onClick={() => run(() => storage.createWorkspace?.(name, data))}
      >
        Crear y abrir espacio
      </Button>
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
