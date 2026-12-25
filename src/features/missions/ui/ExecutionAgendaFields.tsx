import type {
  AppPreferences,
  Mission,
  MissionFormValue,
  QuestData,
} from "../../../shared/kernel/quest";
import { CheckRow, FormGrid } from "../../../shared/ui";
import { MissionScheduleField } from "./MissionScheduleField";
import { MissionTemplateTools } from "./MissionTemplateTools";
import { useState } from "react";

export function ExecutionAgendaFields({
  data,
  draft,
  patch,
  conflicts,
  revision,
  onPreferencesChange,
}: {
  data: QuestData;
  draft: MissionFormValue;
  patch(value: Partial<MissionFormValue>): void;
  conflicts: Mission[];
  revision: number;
  onPreferencesChange?: (patch: Partial<AppPreferences>, message: string) => void;
}) {
  const [templateRevision, setTemplateRevision] = useState(0);
  const [expanded, setExpanded] = useState(Boolean(draft.sessions.length));
  return (
    <details open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>Agenda (opcional)</summary>
      {onPreferencesChange && (
        <MissionTemplateTools
          data={data}
          value={draft}
          onApply={template => {
            patch({ ...template, replaceOccupied: false });
            setTemplateRevision(current => current + 1);
          }}
          onChange={onPreferencesChange}
        />
      )}
      <FormGrid>
        <MissionScheduleField
          key={revision + ":" + templateRevision}
          data={data}
          sessions={draft.sessions}
          onChange={sessions => patch({ sessions, replaceOccupied: false })}
        />
        {conflicts.length > 0 && (
          <CheckRow className="wide-field">
            <input
              type="checkbox"
              checked={draft.replaceOccupied}
              onChange={event => patch({ replaceOccupied: event.target.checked })}
            />
            <span>
              Aplazar las ejecuciones en conflicto:{" "}
              {conflicts
                .map(item => data.games.find(activity => activity.id === item.gameId)?.title)
                .join(", ")}
            </span>
          </CheckRow>
        )}
        {Boolean(draft.sessions.length) && (
          <>
            <label>
              <span>Duración mínima (min)</span>
              <input
                type="number"
                min="10"
                max="600"
                value={draft.durationMin}
                onChange={event => patch({ durationMin: Number(event.target.value) })}
              />
            </label>
            <label>
              <span>Duración máxima (min)</span>
              <input
                type="number"
                min={draft.durationMin}
                max="600"
                value={draft.durationMax}
                onChange={event => patch({ durationMax: Number(event.target.value) })}
              />
            </label>
          </>
        )}
      </FormGrid>
    </details>
  );
}
