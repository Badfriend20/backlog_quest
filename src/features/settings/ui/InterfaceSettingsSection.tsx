import type { QuestData } from "../../../shared/kernel/quest";
import { Switch, Eyebrow } from "../../../shared/ui";
import type { SettingsChangeHandler } from "./settingsTypes";
import { SettingsCard } from "./SettingsStyles";

export function InterfaceSettingsSection({
  data,
  onChange,
}: {
  data: QuestData;
  onChange: SettingsChangeHandler;
}) {
  return (
    <SettingsCard>
      <Eyebrow>INTERFAZ</Eyebrow>
      <h2>Presentación</h2>
      <div className="settings-form">
        <div className="setting-with-description">
          <Switch
            checked={data.preferences.compactCards}
            onChange={event =>
              onChange({ compactCards: event.target.checked }, "Densidad de tarjetas actualizada.")
            }
          >
            Vista compacta de tarjetas y lista
          </Switch>
          <small>
            Reduce el relleno y los espacios verticales en Inicio, Colección y Lista; no oculta
            información.
          </small>
        </div>
        <Switch
          checked={data.preferences.showTooltips}
          onChange={event =>
            onChange({ showTooltips: event.target.checked }, "Tooltips actualizados.")
          }
        >
          Mostrar explicaciones en chips
        </Switch>
        <Switch
          checked={data.preferences.hidePrivateByDefault}
          onChange={event =>
            onChange(
              { hidePrivateByDefault: event.target.checked },
              "Privacidad predeterminada actualizada."
            )
          }
        >
          Ocultar actividades privadas por defecto
        </Switch>
        <Switch
          checked={data.preferences.confirmDestructiveActions}
          onChange={event =>
            onChange(
              { confirmDestructiveActions: event.target.checked },
              "Confirmaciones destructivas actualizadas."
            )
          }
        >
          Confirmar abandonar o enviar al final
        </Switch>
      </div>
    </SettingsCard>
  );
}
