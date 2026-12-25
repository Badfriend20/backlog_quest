import { useState } from "react";
import type {
  QuestData,
  Mission,
  MissionFormValue,
  AppPreferences,
} from "../../../shared/kernel/quest";
import {
  selectableCopyDeviceIds,
  copyDeviceLabel,
  deviceName,
} from "../../../shared/kernel/questSelectors";
import { findScheduleConflicts } from "../../../shared/kernel/schedule";
import { DeviceSelect } from "../../devices";
import { Button, CheckRow, FormGrid, Modal, ModalActions } from "../../../shared/ui";
import { ExecutionAgendaFields } from "./ExecutionAgendaFields";
import { ExecutionHistoryFields } from "./ExecutionHistoryFields";
import { MissionsScope } from "./MissionsStyles";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import { useExecutionDraft } from "./useExecutionDraft";

export function MissionEditor({
  data,
  mission,
  initialGameId,
  onClose,
  onSave,
  onManageContents,
  onPreferencesChange,
}: {
  data: QuestData;
  mission: Mission | null;
  initialGameId: string | null;
  onClose: () => void;
  onSave: (form: MissionFormValue) => void;
  onManageContents: (gameId: string) => void;
  onPreferencesChange?: (patch: Partial<AppPreferences>, message: string) => void;
}) {
  const terms = useVocabulary();
  const {
    game,
    draft,
    patch,
    chooseIntent,
    chooseJourney,
    chooseGame,
    openJourneys,
    selected,
    dirty,
    revision,
  } = useExecutionDraft(data, mission, initialGameId);
  const [error, setError] = useState("");
  const past = draft.intent === "past";
  const copy = game?.copies.find(item => item.id === draft.copyId);
  const resources = copy
    ? selectableCopyDeviceIds(data, copy)
    : data.platforms.filter(item => item.active).map(item => item.id);
  const formerAccess = selected?.copyId ?? mission?.copyId;
  const changedAccess = Boolean(
    formerAccess &&
    formerAccess !== draft.copyId &&
    selected?.status !== "Planificado" &&
    selected?.status !== "Pendiente" &&
    mission?.status !== "planned"
  );
  const conflicts = past
    ? []
    : findScheduleConflicts(
        data,
        draft.sessions,
        mission?.id ?? data.missions.find(item => item.playthroughId === draft.journeyId)?.id
      );
  const confirmClose = () => !dirty || window.confirm("¿Salir sin guardar los cambios?");
  if (!game) return null;
  function save() {
    try {
      onSave({
        ...draft,
        sessions: past ? [] : draft.sessions,
        activeDevice: draft.activeDeviceId ? deviceName(data, draft.activeDeviceId) : "",
        slotId: draft.sessions[0]?.slotId ?? "flexible",
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el recorrido.");
    }
  }
  const valid =
    (!game.archived || past) &&
    (!draft.activeDeviceId || resources.includes(draft.activeDeviceId)) &&
    (!changedAccess || draft.sameProgressConfirmed) &&
    (draft.intent !== "continue" || Boolean(draft.journeyId || mission)) &&
    (!conflicts.length || draft.replaceOccupied);
  return (
    <MissionsScope>
      <Modal
        eyebrow="Recorrido"
        title={`${capitalizeTerm(terms.journey)}: ${game.title}`}
        onClose={onClose}
        dirty={dirty}
        canClose={confirmClose}
      >
        <FormGrid>
          {!initialGameId && !mission && (
            <label className="wide-field">
              <span>{capitalizeTerm(terms.activity)}</span>
              <select value={game.id} onChange={event => chooseGame(event.target.value)}>
                {data.games
                  .filter(
                    item =>
                      !item.private || !data.preferences.hidePrivateByDefault || item.id === game.id
                  )
                  .map(item => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {!mission && (
            <label className="wide-field">
              <span>¿Qué quieres hacer?</span>
              <select
                value={draft.intent}
                onChange={event => chooseIntent(event.target.value as MissionFormValue["intent"])}
              >
                <option value="new">Iniciar nuevo {terms.journey}</option>
                <option value="continue" disabled={!openJourneys.length}>
                  Continuar uno existente
                </option>
                <option value="plan">Planificar para después</option>
                <option value="past">Registrar uno pasado</option>
              </select>
            </label>
          )}
          {draft.intent === "continue" && !mission && (
            <label className="wide-field">
              <span>{capitalizeTerm(terms.journey)} a continuar</span>
              <select
                value={draft.journeyId ?? ""}
                onChange={event => chooseJourney(event.target.value)}
              >
                <option value="">Selecciona uno</option>
                {openJourneys.map(item => (
                  <option key={item.id} value={item.id}>
                    #{item.number} · {item.contentTitle || game.title} · {item.status}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="wide-field">
            <span>¿Qué vas a {past ? "registrar" : "hacer"}?</span>
            <select
              value={draft.contentId}
              disabled={Boolean(selected || mission)}
              onChange={event => patch({ contentId: event.target.value })}
            >
              <option value="">Actividad completa</option>
              {game.contents
                .filter(item => !item.retired || past || item.id === draft.contentId)
                .map(content => (
                  <option key={content.id} value={content.id}>
                    {content.title}
                    {content.retired ? " · retirado" : ""}
                  </option>
                ))}
            </select>
            {!selected && !mission && (
              <Button
                variant="text"
                onClick={() => {
                  if (confirmClose()) onManageContents(game.id);
                }}
              >
                Administrar {terms.contents}
              </Button>
            )}
          </label>
          <label className="wide-field">
            <span>{capitalizeTerm(terms.variant)} (opcional)</span>
            <select
              value={draft.copyId}
              onChange={event => {
                const copyId = event.target.value;
                const next = game.copies.find(item => item.id === copyId);
                patch({
                  copyId,
                  activeDeviceId:
                    next && !selectableCopyDeviceIds(data, next).includes(draft.activeDeviceId)
                      ? ""
                      : draft.activeDeviceId,
                  sameProgressConfirmed: false,
                });
              }}
            >
              <option value="">Sin registrar</option>
              {game.copies
                .filter(item => !item.retired || past || item.id === draft.copyId)
                .map(item => (
                  <option key={item.id} value={item.id}>
                    {[
                      item.library,
                      item.ownership,
                      copyDeviceLabel(data, item),
                      item.retired ? "Retirado" : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </option>
                ))}
            </select>
          </label>
          <label htmlFor="mission-device" className="wide-field">
            <span>{capitalizeTerm(terms.resource)} (opcional)</span>
            <DeviceSelect
              id="mission-device"
              data={data}
              selectedId={draft.activeDeviceId}
              allowedIds={resources}
              onChange={activeDeviceId => patch({ activeDeviceId })}
            />
          </label>
          {changedAccess && (
            <CheckRow className="wide-field">
              <input
                type="checkbox"
                checked={Boolean(draft.sameProgressConfirmed)}
                onChange={event => patch({ sameProgressConfirmed: event.target.checked })}
              />
              <span>Confirmo que conservo el mismo progreso; no es un recorrido distinto.</span>
            </CheckRow>
          )}
          {past && <ExecutionHistoryFields draft={draft} patch={patch} />}
        </FormGrid>
        {!past && (
          <ExecutionAgendaFields
            key={revision}
            data={data}
            draft={draft}
            patch={patch}
            conflicts={conflicts}
            revision={revision}
            onPreferencesChange={onPreferencesChange}
          />
        )}
        <FormGrid>
          <label className="wide-field">
            <span>Notas o punto actual (opcional)</span>
            <textarea
              rows={3}
              value={draft.notes}
              onChange={event => patch({ notes: event.target.value })}
            />
          </label>
        </FormGrid>
        {error && <p role="alert">{error}</p>}
        <ModalActions>
          <Button
            onClick={() => {
              if (confirmClose()) onClose();
            }}
          >
            Cancelar
          </Button>
          <Button variant="primary" disabled={!valid} onClick={save}>
            {saveLabel(draft.intent, mission?.status)}
          </Button>
        </ModalActions>
      </Modal>
    </MissionsScope>
  );
}

function saveLabel(intent: MissionFormValue["intent"], status?: Mission["status"]) {
  if (intent === "past") return "Registrar";
  if (intent === "plan") return "Planificar";
  if (status === "active") return "Guardar cambios";
  if (intent === "continue") return "Continuar";
  return "Iniciar";
}
