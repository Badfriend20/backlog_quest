import { useState } from "react";
import type { AppPreferences, SavedTheme, ThemeColors } from "../../../shared/kernel/quest";
import {
  saveTheme,
  exportTheme,
  parseTheme,
  themeContrastIssues,
} from "../../../shared/kernel/themePreferences";
import { Button, FormGrid, CardSurface } from "../../../shared/ui";
import { getThemeColors } from "../domain/themes";
import { useSystemTheme } from "./useSystemTheme";
type Props = {
  preferences: AppPreferences;
  onChange(patch: Partial<AppPreferences>, message: string): void;
};
export function SavedThemes({ preferences, onChange }: Props) {
  const items = preferences.savedThemes ?? [];
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Pick<SavedTheme, "name" | "colors"> | null>(null);
  const systemLight = useSystemTheme();
  const current = items.find(item => item.id === selected);
  const colors = getThemeColors(preferences.theme, preferences.customTheme, systemLight);
  function select(id: string) {
    setPending(null);
    setSelected(id);
    setName(items.find(item => item.id === id)?.name ?? "");
    setError("");
  }
  function store(palette: ThemeColors, id?: string) {
    const issues = themeContrastIssues(palette);
    if (
      issues.length &&
      !window.confirm(
        "La paleta no alcanza contraste AA en " +
          issues.length +
          " combinaciones. ¿Guardar de todas formas?"
      )
    )
      return;
    const next = saveTheme(items, name, palette, id);
    if (!next) {
      setError("Usa un nombre de tema único de 1 a 80 caracteres.");
      return;
    }
    onChange(
      {
        savedThemes: next,
        ...(preferences.activeSavedThemeId === id && id ? { customTheme: palette } : {}),
      },
      "Tema guardado."
    );
    setSelected(id ?? next.at(-1)!.id);
    setPending(null);
    setError("");
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          exportTheme({
            name: current?.name ?? (name || "Mi tema"),
            colors: current?.colors ?? colors,
          }),
        ],
        { type: "application/json" }
      )
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "backlog-quest-tema.json";
    a.click();
    URL.revokeObjectURL(url);
  }
  async function read(file?: File) {
    if (!file) return;
    try {
      if (file.size > 64_000) throw new Error("Archivo de tema demasiado grande.");
      const parsed = parseTheme(await file.text());
      setPending(parsed);
      setSelected("");
      setName(parsed.name);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo importar el tema.");
      setPending(null);
    }
  }
  return (
    <CardSurface className="settings-inset">
      <h3>Mis temas</h3>
      <p>
        Guarda paletas independientes. Cambiar un color crea una edición del tema actual sin
        sobrescribir los guardados.
      </p>
      <FormGrid>
        <label>
          Tema guardado
          <select
            aria-label="Tema guardado"
            value={selected}
            onChange={e => select(e.target.value)}
          >
            <option value="">Nuevo tema</option>
            {items.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
                {preferences.activeSavedThemeId === item.id ? " (aplicado)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nombre del tema
          <input value={name} maxLength={80} onChange={e => setName(e.target.value)} />
        </label>
      </FormGrid>
      <div className="button-stack">
        {current && (
          <>
            <Button
              onClick={() =>
                onChange(
                  {
                    theme: "custom",
                    customTheme: { ...current.colors },
                    activeSavedThemeId: current.id,
                  },
                  "Tema guardado aplicado."
                )
              }
            >
              Aplicar tema
            </Button>
            <Button onClick={() => store(current.colors, current.id)}>Renombrar tema</Button>
            <Button
              onClick={() => {
                if (window.confirm("¿Actualizar la paleta guardada con los colores actuales?"))
                  store(colors, current.id);
              }}
            >
              Actualizar tema guardado
            </Button>
            <Button
              onClick={() => {
                setName((current.name + " copia").slice(0, 80));
                const next = saveTheme(
                  items,
                  (current.name + " copia").slice(0, 80),
                  current.colors
                );
                if (!next) {
                  setError("Cambia el nombre y usa Duplicar con nombre.");
                  return;
                }
                onChange({ savedThemes: next }, "Tema duplicado.");
                setSelected(next.at(-1)!.id);
              }}
            >
              Duplicar tema
            </Button>
            <Button onClick={() => store(current.colors)}>Duplicar con nombre</Button>
            <Button
              onClick={() => {
                if (window.confirm("¿Eliminar este tema guardado?")) {
                  onChange(
                    {
                      savedThemes: items.filter(item => item.id !== selected),
                      ...(preferences.activeSavedThemeId === selected
                        ? { activeSavedThemeId: undefined }
                        : {}),
                    },
                    "Tema eliminado."
                  );
                  select("");
                }
              }}
            >
              Eliminar tema
            </Button>
          </>
        )}
        <Button variant="primary" onClick={() => store(colors)}>
          Guardar paleta actual
        </Button>
        <Button onClick={download}>Exportar tema JSON</Button>
      </div>
      <label>
        Importar tema JSON
        <input
          type="file"
          accept=".json,application/json"
          onChange={e => {
            void read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {pending && (
        <div>
          <h4>Vista previa: {pending.name}</h4>
          <div className="theme-swatches" aria-label="Colores del tema importado">
            {[pending.colors.background, pending.colors.primary, pending.colors.accent].map(
              (color, i) => (
                <i key={i} style={{ background: color }} />
              )
            )}
          </div>
          <p>
            {themeContrastIssues(pending.colors).length
              ? "Contraste insuficiente en algunas combinaciones."
              : "Contraste de texto y acentos AA correcto."}
          </p>
          <Button onClick={() => store(pending.colors)}>Guardar como nuevo tema</Button>{" "}
          <Button onClick={() => setPending(null)}>Cancelar importación</Button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </CardSurface>
  );
}
