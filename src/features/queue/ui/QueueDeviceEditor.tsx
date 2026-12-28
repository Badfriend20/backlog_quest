import { useState } from "react";
import type { Activity, QuestData, QueueItem } from "../../../shared/kernel/quest";
import {
  compatibleQueueCopies,
  linkedQueueCopies,
  type QueueDeviceEdit,
} from "../../../shared/kernel/queueDevices";
import { Button, CheckRow, FormGrid, Modal, ModalActions } from "../../../shared/ui";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

export function QueueDeviceEditor({
  data,
  game,
  item,
  onClose,
  onSave,
}: {
  data: QuestData;
  game: Activity;
  item: QueueItem;
  onClose: () => void;
  onSave: (edits: QueueDeviceEdit[]) => string | undefined;
}) {
  const terms = useVocabulary();
  const [deviceId, setDeviceId] = useState(item.deviceFixed ? (item.preferredDeviceId ?? "") : "");
  const [copyId, setCopyId] = useState(item.deviceFixed ? (item.preferredCopyId ?? "") : "");
  const [link, setLink] = useState(false);
  const [error, setError] = useState("");
  const active = data.platforms.filter(device => device.active);
  const compatible = compatibleQueueCopies(data, game, deviceId);
  const linked = linkedQueueCopies(data, game, deviceId);
  const needsLink = Boolean(copyId && !linked.some(copy => copy.id === copyId));
  const chosen = compatible.some(copy => copy.id === copyId);
  const reason = assignmentBlocker();
  function assignmentBlocker() {
    if (!deviceId || (!game.copies.length && active.some(device => device.id === deviceId)))
      return "";
    if (!active.some(device => device.id === deviceId))
      return "Selecciona un dispositivo activo o vuelve a la rotación automática.";
    if (!compatible.length) return "No hay copias de un canal compatible con este dispositivo.";
    if (copyId && !chosen) return "Elige una copia compatible.";
    if (!copyId && !linked.length) return "Elige una copia compatible para vincularla.";
    if (needsLink && !link) return "Confirma el vínculo con la copia elegida.";
    return "";
  }
  function changeDevice(id: string) {
    setDeviceId(id);
    setCopyId("");
    setLink(false);
    setError("");
  }
  return (
    <Modal
      size="sheet"
      eyebrow="LISTA"
      title={`${capitalizeTerm(terms.resource)} · ${game.title}`}
      onClose={onClose}
    >
      <FormGrid>
        <label className="wide-field">
          <span>{capitalizeTerm(terms.resource)} para la próxima partida</span>
          <select value={deviceId} onChange={event => changeDevice(event.target.value)}>
            <option value="">Automático (rotación)</option>
            {deviceId && !active.some(device => device.id === deviceId) && (
              <option value={deviceId}>
                No disponible · {data.platforms.find(device => device.id === deviceId)?.name ?? ""}
              </option>
            )}
            {active.map(device => (
              <option key={device.id} value={device.id}>
                {device.name}
              </option>
            ))}
          </select>
        </label>
        {deviceId && game.copies.length > 0 && (
          <label className="wide-field">
            <span>{capitalizeTerm(terms.variant)}</span>
            <select
              value={copyId}
              onChange={event => {
                setCopyId(event.target.value);
                setLink(false);
                setError("");
              }}
            >
              <option value="">
                {linked.length ? "Cualquiera vinculada" : "Selecciona una compatible"}
              </option>
              {copyId && !chosen && <option value={copyId}>Copia no disponible</option>}
              {compatible.map(copy => (
                <option key={copy.id} value={copy.id}>
                  {[copy.library, copy.ownership].filter(Boolean).join(" · ")}
                  {linked.some(entry => entry.id === copy.id) ? "" : " · Vincular"}
                </option>
              ))}
            </select>
            {!compatible.length && (
              <small>No hay copias de un canal compatible con este dispositivo.</small>
            )}
          </label>
        )}
        {deviceId && needsLink && chosen && (
          <CheckRow className="wide-field">
            <input
              type="checkbox"
              checked={link}
              onChange={event => setLink(event.target.checked)}
            />{" "}
            Vincular el dispositivo a esta {terms.variant}
          </CheckRow>
        )}
        <small className="wide-field">
          {deviceId
            ? "La rotación recomendará este dispositivo hasta que cambies la asignación."
            : "La rotación podrá elegir cualquier combinación vinculada y compatible."}{" "}
          Las partidas existentes no cambian.
        </small>
        {reason && <output className="wide-field">{reason}</output>}
        {error && (
          <p className="wide-field" role="alert">
            {error}
          </p>
        )}
      </FormGrid>
      <ModalActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="primary"
          disabled={Boolean(reason)}
          onClick={() => {
            const result = onSave([
              {
                gameId: game.id,
                selection: deviceId
                  ? { mode: "assigned", deviceId, copyId: copyId || undefined, link }
                  : { mode: "auto" },
              },
            ]);
            if (result) setError(result);
            else onClose();
          }}
        >
          Guardar asignación
        </Button>
      </ModalActions>
    </Modal>
  );
}
