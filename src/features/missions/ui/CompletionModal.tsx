import { useState } from "react";
import type { QuestData, CompletionFormValue, Mission } from "../../../shared/kernel/quest";
import { Button, FormGrid, Modal, ModalActions, RelationSummary } from "../../../shared/ui";
import { MissionsScope } from "./MissionsStyles";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

export function CompletionModal({
  data,
  mission,
  onClose,
  onComplete,
}: {
  data: QuestData;
  mission: Mission;
  onClose: () => void;
  onComplete: (form: CompletionFormValue) => void;
}) {
  const terms = useVocabulary();
  const game = data.games.find(item => item.id === mission.gameId)!;
  const journey = game.playthroughs.find(play => play.id === mission.playthroughId);
  const [result, setResult] = useState<CompletionFormValue["result"]>("Terminado");
  const [scope, setScope] = useState<CompletionFormValue["scope"]>(
    mission.contentId ? "content" : "game"
  );
  const [replayIntent, setReplayIntent] = useState<CompletionFormValue["replayIntent"]>("maybe");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  function save() {
    try {
      onComplete({
        result,
        scope,
        replayIntent,
        notes,
        copyId: mission.copyId,
        device: mission.activeDevice,
        deviceId: mission.activeDeviceId ?? "",
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cerrar el recorrido.");
    }
  }
  return (
    <MissionsScope>
      <Modal
        eyebrow={mission.contentTitle}
        title={`Cerrar ${terms.journey}: ${game.title}`}
        onClose={onClose}
      >
        <RelationSummary>
          <div>
            <span>{capitalizeTerm(terms.journey)}</span>
            <strong>
              {journey
                ? `#${journey.number} · ${mission.contentTitle}`
                : mission.contentTitle || game.title}
            </strong>
          </div>
        </RelationSummary>
        <FormGrid>
          <label>
            <span>Resultado</span>
            <select
              value={result}
              onChange={event => setResult(event.target.value as CompletionFormValue["result"])}
            >
              <option value="Terminado">{terms.statusFinished}</option>
              <option value="Completado">{terms.statusCompleted}</option>
            </select>
          </label>
          {mission.contentId && (
            <label>
              <span>Qué estás cerrando</span>
              <select
                value={scope}
                onChange={event => setScope(event.target.value as CompletionFormValue["scope"])}
              >
                <option value="content">Solo {mission.contentTitle}</option>
                <option value="game">También cuenta como terminación de la actividad</option>
              </select>
            </label>
          )}
          <label>
            <span>¿Quieres repetir {terms.activity}?</span>
            <select
              value={replayIntent}
              onChange={event =>
                setReplayIntent(event.target.value as CompletionFormValue["replayIntent"])
              }
            >
              <option value="yes">Sí, repetición futura</option>
              <option value="maybe">Quizá, más adelante</option>
              <option value="no">No, al final de la lista</option>
            </select>
          </label>
          <label className="wide-field">
            <span>Notas finales (opcional)</span>
            <textarea rows={3} value={notes} onChange={event => setNotes(event.target.value)} />
          </label>
        </FormGrid>
        {error && <p role="alert">{error}</p>}
        <ModalActions>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={save}>
            Confirmar cierre
          </Button>
        </ModalActions>
      </Modal>
    </MissionsScope>
  );
}
