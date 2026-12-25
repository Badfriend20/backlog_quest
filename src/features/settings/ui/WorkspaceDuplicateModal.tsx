import { useState } from "react";
import type { WorkspaceSource } from "../../../shared/kernel/workspaces";
import { Button, CheckRow, FormGrid, Modal, ModalActions } from "../../../shared/ui";

export function WorkspaceDuplicateModal({
  source,
  onConfirm,
  onClose,
}: {
  source: WorkspaceSource;
  onConfirm(name: string): void;
  onClose(): void;
}) {
  const [name, setName] = useState(source.name + " (copia)");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  return (
    <Modal title="Duplicar espacio completo" eyebrow={source.name} onClose={onClose}>
      <p>
        Se copiarán {source.activityCount} actividades, {source.journeyCount} recorridos
        registrados, sus relaciones, agenda, historial y configuración. El original no cambiará.
      </p>
      <FormGrid>
        <label className="wide-field">
          <span>Nombre del duplicado</span>
          <input value={name} maxLength={60} onChange={event => setName(event.target.value)} />
        </label>
        <CheckRow className="wide-field">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={event => setConfirmed(event.target.checked)}
          />
          <span>
            Copiar todo
            {source.privateCount
              ? ", incluidas " + source.privateCount + " actividades privadas"
              : ""}
            .
          </span>
        </CheckRow>
      </FormGrid>
      <small>
        Para reutilizar solo catálogos o ajustes, crea un nuevo espacio en lugar de duplicarlo.
      </small>
      {error && <p role="alert">{error}</p>}
      <ModalActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="primary"
          disabled={!confirmed || !name.trim()}
          onClick={() => {
            try {
              onConfirm(name);
              onClose();
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : "No se pudo duplicar el espacio.");
            }
          }}
        >
          Duplicar espacio
        </Button>
      </ModalActions>
    </Modal>
  );
}
