import type { QuestData } from "../../../shared/kernel/quest";
import { Eyebrow } from "../../../shared/ui";
import type { SettingsChangeHandler } from "./settingsTypes";
import { SettingsCard } from "./SettingsStyles";

export function CalendarSettingsSection({
  data,
  onChange,
}: {
  data: QuestData;
  onChange: SettingsChangeHandler;
}) {
  return (
    <SettingsCard>
      <Eyebrow>CALENDARIO</Eyebrow>
      <h2>Inicio de semana</h2>
      <p>Define el primer día de la cuadrícula mensual del plan.</p>
      <div className="settings-form">
        <label>
          <span>La semana comienza</span>
          <select
            value={data.preferences.weekStartsOn}
            onChange={event =>
              onChange(
                { weekStartsOn: Number(event.target.value) as 0 | 1 },
                "Inicio de semana actualizado."
              )
            }
          >
            <option value={1}>Lunes</option>
            <option value={0}>Domingo</option>
          </select>
        </label>
      </div>
    </SettingsCard>
  );
}
