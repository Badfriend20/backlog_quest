import type { ExecutionContext } from "../../../shared/kernel/journeyModel";
import { useId, useState } from "react";
import type {
  QuestData,
  Mission,
  MissionFormValue,
  AppPreferences,
} from "../../../shared/kernel/quest";
import { deviceName } from "../../../shared/kernel/questSelectors";
import { findScheduleConflicts } from "../../../shared/kernel/schedule";
import { Button, FormGrid, Modal, ModalActions } from "../../../shared/ui";
import { ExecutionAgendaFields } from "./ExecutionAgendaFields";
import { ExecutionHistoryFields } from "./ExecutionHistoryFields";
import { MissionsScope } from "./MissionsStyles";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import { useExecutionDraft } from "./useExecutionDraft";
import { ExecutionContextFields } from "./ExecutionContextFields";
import { executionDraftBlockers } from "./executionDraftBlockers";

export function MissionEditor({
  data,
  mission,
  initialGameId,
  initialContext,
  onClose,
  onSave,
  onManageContents,
  onPreferencesChange,
}: {
  data: QuestData;
  mission: Mission | null;
  initialGameId: string | null;
  initialContext?: ExecutionContext;
  onClose: () => void;
  onSave: (form: MissionFormValue) => void;
  onManageContents: (gameId: string) => void;
  onPreferencesChange?: (patch: Partial<AppPreferences>, message: string) => void;
}) {
  const terms = useVocabulary();
  const {
    game,
    draft,
    patch: patchDraft,
    chooseIntent,
    chooseJourney,
    chooseGame,
    openJourneys,
    selected,
    dirty,
    revision,
  } = useExecutionDraft(data, mission, initialGameId, initialContext);
  const [error, setError] = useState("");
  const blockersId = useId();
  const patch = (value: Partial<MissionFormValue>) => {
    setError("");
    patchDraft(value);
  };
  const past = draft.intent === "past";
  const mayCorrect = Boolean(
    mission && selected?.execution && selected.execution.state !== "planned"
  );
  const formerDevice = selected?.deviceId ?? mission?.activeDeviceId ?? "";
  const changedContext =
    (selected?.copyId ?? mission?.copyId ?? "") !== draft.copyId ||
    formerDevice !== draft.activeDeviceId;
  const formerAccess = selected?.copyId ?? mission?.copyId;
  const changedAccess = Boolean(
    formerAccess &&
    formerAccess !== draft.copyId &&
    selected?.execution?.state !== "planned" &&
    !(selected?.execution?.state === "deferred" && !selected.execution.startedOn) &&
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
  const blocking = executionDraftBlockers(data, game, draft, terms, {
    past,
    mayCorrect,
    changedAccess,
    hasMission: Boolean(mission),
    conflicts,
  });
  const valid = blocking.length === 0;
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
          <ExecutionContextFields
            data={data}
            game={game}
            draft={draft}
            patch={patch}
            past={past}
            editing={Boolean(mission)}
            changedAccess={changedAccess}
            changedContext={changedContext}
            mayCorrect={mayCorrect}
          />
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
        {blocking.length > 0 && (
          <output id={blockersId} className="occupied-warning execution-blockers">
            <strong>Para guardar:</strong>
            {blocking.map(reason => (
              <span key={reason}>{reason}</span>
            ))}
          </output>
        )}
        {error && <p role="alert">{error}</p>}
        <ModalActions>
          <Button
            onClick={() => {
              if (confirmClose()) onClose();
            }}
          >
            Cancelar
          </Button>
          <Button
            variant="primary"
            disabled={!valid}
            aria-describedby={!valid ? blockersId : undefined}
            onClick={save}
          >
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
