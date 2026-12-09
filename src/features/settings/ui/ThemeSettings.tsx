import type { AppPreferences, ThemeColors } from "../../../shared/kernel/quest";
import { Button, Eyebrow, SelectableCardButton } from "../../../shared/ui";
import { SavedThemes } from "./SavedThemes";
import { themeContrastIssues } from "../../../shared/kernel/themePreferences";
import { THEMES } from "../domain/themes";
import { SettingsCard, SettingsSectionHeading } from "./SettingsStyles";

const COLOR_FIELDS: Array<{ key: keyof ThemeColors; label: string }> = [
  { key: "background", label: "Fondo exterior" },
  { key: "container", label: "Contenedor principal" },
  { key: "sidebar", label: "Barra lateral" },
  { key: "panel", label: "Panel" },
  { key: "panelAlt", label: "Panel secundario" },
  { key: "border", label: "Bordes" },
  { key: "text", label: "Texto" },
  { key: "muted", label: "Texto secundario" },
  { key: "primary", label: "Color principal" },
  { key: "accent", label: "Acento" },
  { key: "success", label: "Éxito" },
  { key: "warning", label: "Aviso" },
  { key: "danger", label: "Peligro" },
];

interface ThemeSettingsProps {
  preferences: AppPreferences;
  onChange: (patch: Partial<AppPreferences>, message: string) => void;
}

export function ThemeSettings({ preferences, onChange }: ThemeSettingsProps) {
  function updateColor(key: keyof ThemeColors, value: string) {
    onChange(
      {
        theme: "custom",
        activeSavedThemeId: undefined,
        customTheme: { ...preferences.customTheme, [key]: value },
      },
      "Tema personalizado actualizado."
    );
  }

  return (
    <SettingsCard $wide>
      <SettingsSectionHeading>
        <div>
          <Eyebrow>TEMAS</Eyebrow>
          <h2>Apariencia</h2>
          <p>Elige una combinación predefinida o ajusta cada color manualmente.</p>
        </div>
      </SettingsSectionHeading>
      <div className="theme-grid">
        {THEMES.map(theme => (
          <SelectableCardButton
            $selected={preferences.theme === theme.id}
            key={theme.id}
            onClick={() =>
              onChange(
                { theme: theme.id, activeSavedThemeId: undefined },
                `Tema ${theme.label} aplicado.`
              )
            }
          >
            <span className="theme-swatches" aria-hidden="true">
              <i style={{ background: theme.colors.background }} />
              <i style={{ background: theme.colors.primary }} />
              <i style={{ background: theme.colors.accent }} />
            </span>
            <strong>{theme.label}</strong>
            <small>{theme.description}</small>
          </SelectableCardButton>
        ))}
        <SelectableCardButton
          $selected={preferences.theme === "system"}
          onClick={() =>
            onChange(
              { theme: "system", activeSavedThemeId: undefined },
              "Tema del sistema aplicado."
            )
          }
        >
          <strong>Automático</strong>
          <small>Claro u oscuro según tu dispositivo.</small>
        </SelectableCardButton>
        <SelectableCardButton
          $selected={preferences.theme === "custom"}
          onClick={() => onChange({ theme: "custom" }, "Tema personalizado aplicado.")}
        >
          <span className="theme-swatches" aria-hidden="true">
            <i style={{ background: preferences.customTheme.background }} />
            <i style={{ background: preferences.customTheme.primary }} />
            <i style={{ background: preferences.customTheme.accent }} />
          </span>
          <strong>Personalizado</strong>
          <small>Colores elegidos manualmente.</small>
        </SelectableCardButton>
      </div>
      {preferences.theme === "custom" && (
        <div className="theme-grid">
          {THEMES.map(theme => (
            <Button
              key={theme.id}
              onClick={() =>
                onChange(
                  {
                    theme: "custom",
                    activeSavedThemeId: undefined,
                    customTheme: { ...theme.colors },
                  },
                  "Paleta copiada al tema personalizado."
                )
              }
            >
              Partir de {theme.label}
            </Button>
          ))}
        </div>
      )}
      <SavedThemes preferences={preferences} onChange={onChange} />
      {preferences.theme === "custom" &&
        themeContrastIssues(preferences.customTheme).length > 0 && (
          <output>
            Algunos colores no alcanzan contraste AA de 4.5:1. Revisa el texto y los acentos antes
            de guardar una paleta.
          </output>
        )}
      {preferences.theme === "custom" && (
        <div className="color-grid">
          {COLOR_FIELDS.map(field => (
            <label key={field.key}>
              <span>{field.label}</span>
              <input
                type="color"
                value={preferences.customTheme[field.key]}
                onChange={event => updateColor(field.key, event.target.value)}
              />
              <code>{preferences.customTheme[field.key]}</code>
            </label>
          ))}
        </div>
      )}
    </SettingsCard>
  );
}
