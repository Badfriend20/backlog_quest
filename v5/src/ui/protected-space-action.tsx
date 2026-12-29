import { useState } from "react";
import type { ReactNode } from "react";
import type { SpaceDocument } from "../domain/model";
import { downloadJson } from "../platform/files";
import { Button, Dialog, Field } from "./primitives";
import { Check } from "./core-shared";

export function ProtectedSpaceAction({
  space,
  action,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  space: SpaceDocument;
  action: "clear" | "delete";
  busy: boolean;
  error: ReactNode;
  onClose: () => void;
  onConfirm: (confirmation: string) => Promise<void>;
}) {
  const [prepared, setPrepared] = useState(false);
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState("");
  const [downloadError, setDownloadError] = useState("");
  return (
    <Dialog
      title={action === "clear" ? "Vaciar espacio" : "Eliminar espacio archivado"}
      busy={busy}
      onClose={onClose}
    >
      <strong>{space.space.name}</strong>
      <p>
        {space.activities.length} actividades · {space.planning.queue.length} intenciones ·{" "}
        {space.events.length} eventos.
      </p>
      <p>
        {action === "clear"
          ? "Se borrarán las actividades y su historial, pero se conservarán los catálogos y la configuración."
          : "Se eliminará el espacio completo con su configuración, catálogos e historial."}{" "}
        Los demás espacios no se modificarán.
      </p>
      <Button
        disabled={busy}
        onClick={() => {
          try {
            downloadJson(
              space,
              "backlog-quest-v6-antes-de-" +
                action +
                "-" +
                new Date().toISOString().slice(0, 10) +
                ".json"
            );
            setPrepared(true);
            setDownloadError("");
          } catch (e) {
            setDownloadError(e instanceof Error ? e.message : "No se pudo preparar el respaldo.");
          }
        }}
      >
        Descargar respaldo del espacio
      </Button>
      {downloadError && <p role="alert">{downloadError}</p>}
      <Check
        label="Confirmo que guardé el respaldo"
        checked={saved}
        disabled={!prepared || busy}
        onChange={setSaved}
      />
      <Field label="Escribe el nombre exacto del espacio">
        <input value={name} disabled={!saved || busy} onChange={e => setName(e.target.value)} />
      </Field>
      {error}
      <Button
        variant="danger"
        disabled={!prepared || !saved || name !== space.space.name || busy}
        onClick={() => void onConfirm(name)}
      >
        {action === "clear" ? "Confirmar vaciado" : "Confirmar eliminación"}
      </Button>
    </Dialog>
  );
}
