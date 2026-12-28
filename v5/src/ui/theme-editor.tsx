import { useState } from "react";
import type { Palette, SpaceDocument } from "../domain/model";
import { inspectPalette, midnightPalette, resolvePalette } from "../domain/theme";
import { setAppearance } from "../application/commands";
import { Button, Field } from "./primitives";
import type { StageProps } from "./core-shared";

const names: Record<keyof Palette, string> = {
  background: "Fondo",
  container: "Área principal",
  sidebar: "Navegación",
  panel: "Tarjetas",
  panelAlt: "Controles",
  border: "Bordes decorativos",
  text: "Texto",
  muted: "Texto secundario",
  primary: "Acciones principales",
  accent: "Acento / foco",
  success: "Éxito",
  warning: "Advertencia",
  danger: "Peligro",
};
export function ThemeEditor({ space, commit, busy }: { space: SpaceDocument } & StageProps) {
  const a = space.settings.appearance;
  const [draft, setDraft] = useState(() => resolvePalette(a));
  const check = inspectPalette(draft);
  return (
    <details>
      <summary>Editar tema personalizado</summary>
      <p>
        Los cambios se guardan solo en este espacio. Los colores que no pasan contraste mínimo no se
        aplican.
      </p>
      {a?.savedThemes?.length ? (
        <Field label="Cargar paleta guardada">
          <select
            value=""
            onChange={e => {
              const t = a.savedThemes?.find(x => x.id === e.target.value);
              if (t) setDraft({ ...midnightPalette, ...t.colors });
            }}
          >
            <option value="">Elegir paleta…</option>
            {a.savedThemes.map(t => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
      <form
        onSubmit={e => {
          e.preventDefault();
          if (check.errors.length) return;
          void commit(
            w => setAppearance(w, space.space.id, { customColors: draft, theme: "custom" }),
            "Tema personalizado guardado."
          );
        }}
      >
        <div className="fields theme-fields">
          {(Object.keys(names) as (keyof Palette)[]).map(k => (
            <Field key={k} label={names[k]}>
              <input
                type="color"
                value={draft[k]}
                onChange={e => setDraft(x => ({ ...x, [k]: e.target.value }))}
              />
            </Field>
          ))}
        </div>
        {check.errors.length ? (
          <div className="notice notice--error" role="status">
            <strong>Corrige estos contrastes antes de aplicar:</strong>
            <ul>
              {check.errors.map(e => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="theme-preview" style={check.css as React.CSSProperties}>
            <strong>Vista previa</strong>
            <small>Texto secundario</small>
            <div className="actions">
              <span className="button button--primary">Acción</span>
              <span className="pill">Estado</span>
            </div>
          </div>
        )}
        <div className="actions">
          <Button onClick={() => setDraft({ ...midnightPalette })}>Restablecer borrador</Button>
          <Button variant="primary" type="submit" disabled={busy || !!check.errors.length}>
            Guardar tema
          </Button>
        </div>
      </form>
    </details>
  );
}
