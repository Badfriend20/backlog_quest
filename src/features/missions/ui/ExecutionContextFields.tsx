import type { Activity, MissionFormValue, QuestData } from "../../../shared/kernel/quest";
import {
  compatibleResourceIds,
  copyDeviceLabel,
  deviceName,
  selectableCopyDeviceIds,
} from "../../../shared/kernel/questSelectors";
import { Button, CheckRow, Stack } from "../../../shared/ui";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

export function executionContextChoices(data: QuestData, game: Activity, draft: MissionFormValue) {
  const copy = game.copies.find(item => item.id === draft.copyId);
  const active = data.platforms.filter(item => item.active).map(item => item.id);
  const enabled = copy ? selectableCopyDeviceIds(data, copy) : active;
  const resource = draft.activeDeviceId;
  const needsLink = Boolean(resource && !enabled.includes(resource));
  const canLink = Boolean(
    copy &&
    !copy.retired &&
    resource &&
    compatibleResourceIds(data, copy.platformId).includes(resource)
  );
  const alternatives = resource
    ? game.copies.filter(
        item => item.id !== draft.copyId && selectableCopyDeviceIds(data, item).includes(resource)
      )
    : [];
  return { copy, enabled, needsLink, canLink, alternatives };
}

export function ExecutionContextFields({
  data,
  game,
  draft,
  patch,
  past,
  editing,
  changedAccess,
  changedContext,
  mayCorrect,
}: {
  data: QuestData;
  game: Activity;
  draft: MissionFormValue;
  patch(value: Partial<MissionFormValue>): void;
  past: boolean;
  editing: boolean;
  changedAccess: boolean;
  changedContext: boolean;
  mayCorrect: boolean;
}) {
  const terms = useVocabulary();
  const { copy, enabled, needsLink, canLink, alternatives } = executionContextChoices(
    data,
    game,
    draft
  );
  const label = (item: Activity["copies"][number]) =>
    [item.library, item.ownership, copyDeviceLabel(data, item), item.retired ? "Retirado" : ""]
      .filter(Boolean)
      .join(" · ");
  const changeCopy = (copyId: string) =>
    patch({ copyId, linkResourceToAccess: false, sameProgressConfirmed: false });
  const changeDevice = (activeDeviceId: string) =>
    patch({ activeDeviceId, linkResourceToAccess: false });
  const active = data.platforms.filter(item => item.active);
  const linked = active.filter(item => enabled.includes(item.id));
  const others = active.filter(item => !enabled.includes(item.id));
  const unknown = draft.activeDeviceId && !active.some(item => item.id === draft.activeDeviceId);
  const correcting = editing && mayCorrect && draft.correctContext;
  return (
    <>
      <label htmlFor="mission-copy" className="wide-field">
        <span>{capitalizeTerm(terms.variant)} (opcional)</span>
        <select
          id="mission-copy"
          value={draft.copyId}
          onChange={event => changeCopy(event.target.value)}
        >
          <option value="">Sin registrar</option>
          {game.copies
            .filter(item => !item.retired || past || item.id === draft.copyId)
            .map(item => (
              <option key={item.id} value={item.id}>
                {label(item)}
              </option>
            ))}
        </select>
      </label>
      <label htmlFor="mission-device" className="wide-field">
        <span>{capitalizeTerm(terms.resource)} (opcional)</span>
        <select
          id="mission-device"
          value={draft.activeDeviceId}
          onChange={event => changeDevice(event.target.value)}
        >
          <option value="">Por confirmar</option>
          {unknown && (
            <option value={draft.activeDeviceId}>
              {deviceName(data, draft.activeDeviceId)} · No disponible
            </option>
          )}
          {linked.length > 0 && (
            <optgroup label={copy ? `Vinculados a esta ${terms.variant}` : "Disponibles"}>
              {linked.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </optgroup>
          )}
          {others.length > 0 && (
            <optgroup label={`Otros ${terms.resources}`}>
              {others.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
      {needsLink && (
        <div className="wide-field occupied-warning">
          <Stack>
            <p>
              {draft.linkResourceToAccess && canLink
                ? `Al guardar, ${deviceName(data, draft.activeDeviceId)} quedará vinculado a ${copy?.library || copy?.ownership}.`
                : `${deviceName(data, draft.activeDeviceId)} no está habilitado para ${copy?.library || copy?.ownership || terms.variant}. Elige cómo resolverlo.`}
            </p>
            {alternatives.map(item => (
              <Button key={item.id} onClick={() => changeCopy(item.id)}>
                Usar {item.library || item.ownership} · {item.ownership || terms.variant}
              </Button>
            ))}
            {canLink && (
              <Button onClick={() => patch({ linkResourceToAccess: !draft.linkResourceToAccess })}>
                {draft.linkResourceToAccess
                  ? "No vincular"
                  : `Vincular a ${copy?.library || copy?.ownership}`}
              </Button>
            )}
            {!canLink && !alternatives.length && (
              <small>
                Elige otra {terms.variant} o {terms.resource} compatible.
              </small>
            )}
          </Stack>
        </div>
      )}
      {editing && mayCorrect && changedContext && (
        <label className="wide-field">
          <span>Tipo de modificación</span>
          <select
            value={correcting ? "correction" : "transfer"}
            onChange={event =>
              patch({
                correctContext: event.target.value === "correction",
                sameProgressConfirmed: false,
              })
            }
          >
            <option value="correction">Corregir el dato registrado</option>
            <option value="transfer">Registrar un cambio real</option>
          </select>
          <small>
            {correcting
              ? `Conserva ${terms.journey} sin añadir un cambio histórico.`
              : `Conserva el contexto anterior en el historial de ${terms.journey}.`}
          </small>
        </label>
      )}
      {changedAccess && !correcting && (
        <CheckRow className="wide-field">
          <input
            type="checkbox"
            checked={Boolean(draft.sameProgressConfirmed)}
            onChange={event => patch({ sameProgressConfirmed: event.target.checked })}
          />
          <span>Confirmo que conservo el mismo progreso; no es un recorrido distinto.</span>
        </CheckRow>
      )}
    </>
  );
}
