import type { MissionFormValue } from "../../../shared/kernel/quest";
import { CheckRow } from "../../../shared/ui";
import { useVocabulary } from "../../../shared/vocabulary";
export function ExecutionHistoryFields({
  draft,
  patch,
}: {
  draft: MissionFormValue;
  patch(value: Partial<MissionFormValue>): void;
}) {
  const terms = useVocabulary();
  return (
    <>
      <label>
        <span>Fecha inicial (opcional)</span>
        <input
          type="date"
          value={draft.startedOn ?? ""}
          onChange={event => patch({ startedOn: event.target.value })}
        />
      </label>
      <label>
        <span>Fecha final (opcional)</span>
        <input
          type="date"
          value={draft.endedOn ?? ""}
          onChange={event => patch({ endedOn: event.target.value })}
        />
      </label>
      <label className="wide-field">
        <span>Resultado</span>
        <select
          value={draft.outcome ?? "finished"}
          onChange={event => patch({ outcome: event.target.value as MissionFormValue["outcome"] })}
        >
          <option value="finished">{terms.statusFinished}</option>
          <option value="completed">{terms.statusCompleted}</option>
          <option value="abandoned">Abandonado</option>
        </select>
      </label>
      {draft.contentId && draft.outcome !== "abandoned" && (
        <CheckRow className="wide-field">
          <input
            type="checkbox"
            checked={Boolean(draft.completesActivity)}
            onChange={event => patch({ completesActivity: event.target.checked })}
          />
          <span>También cuenta como terminación de la actividad completa</span>
        </CheckRow>
      )}
    </>
  );
}
