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
        <label>
          Tamaño de texto
          <select
            value={data.preferences.fontScale ?? 1}
            onChange={event =>
              onChange({ fontScale: Number(event.target.value) }, "Tamaño de texto actualizado.")
            }
          >
            <option value={1}>Normal (100%)</option>
            <option value={1.1}>Grande (110%)</option>
            <option value={1.2}>Muy grande (120%)</option>
          </select>
        </label>
        <label>
          Movimiento
          <select
            value={data.preferences.motionPreference ?? "system"}
            onChange={event =>
              onChange(
                { motionPreference: event.target.value === "reduced" ? "reduced" : "system" },
                "Preferencia de movimiento actualizada."
              )
            }
          >
            <option value="system">Según el sistema</option>
            <option value="reduced">Reducir animaciones</option>
          </select>
        </label>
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
        <small>
          Los filtros explícitos pueden mostrar privados. El respaldo completo siempre conserva
          todos los datos.
        </small>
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
