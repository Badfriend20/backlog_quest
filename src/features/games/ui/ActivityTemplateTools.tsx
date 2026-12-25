import { useState } from "react";
import type { Activity, AppPreferences, QuestData } from "../../../shared/kernel/quest";
import {
  applyActivityTemplate,
  createActivityTemplate,
} from "../../../shared/kernel/activityTools";
import { Button, FormGrid } from "../../../shared/ui";
export function ActivityTemplateTools({
  data,
  draft,
  onApply,
  onPreferencesChange,
  allowSave = true,
}: {
  data: QuestData;
  draft: Activity;
  onApply?(game: Activity): void;
  allowSave?: boolean;
  onPreferencesChange(patch: Partial<AppPreferences>, message: string): void;
}) {
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const templates = data.preferences.activityTemplates ?? [];
  const template = templates.find(t => t.id === selected);
  return (
    <details>
      <summary>Plantillas reutilizables</summary>
      {!onApply && (
        <p>
          Guarda esta configuración para usarla en una actividad nueva. No se aplica sobre
          actividades existentes.
        </p>
      )}
      <FormGrid>
        <label>
          Plantilla
          <select
            aria-label="Plantilla de actividad"
            value={selected}
            onChange={e => setSelected(e.target.value)}
          >
            <option value="">Elegir</option>
            {templates.map(t => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <div>
          <Button
            disabled={!template || !onApply}
            onClick={() => {
              if (
                template &&
                window.confirm(
                  "¿Aplicar la plantilla? Se reemplazarán los campos y modalidades del borrador nuevo."
                )
              )
                onApply?.(applyActivityTemplate(data, draft, template));
            }}
          >
            Aplicar
          </Button>{" "}
          <Button
            disabled={!template}
            onClick={() => {
              onPreferencesChange(
                { activityTemplates: templates.filter(t => t.id !== selected) },
                "Plantilla eliminada."
              );
              setSelected("");
            }}
          >
            Eliminar plantilla
          </Button>
        </div>
        <label>
          Nombre de plantilla
          <input value={name} onChange={e => setName(e.target.value)} />
        </label>
        <Button
          disabled={!name.trim() || !allowSave}
          onClick={() => {
            onPreferencesChange(
              { activityTemplates: [...templates, createActivityTemplate(name, draft)] },
              "Plantilla guardada."
            );
            setName("");
          }}
        >
          Guardar configuración como plantilla
        </Button>
      </FormGrid>
      {!allowSave && (
        <small>
          Guarda primero la actividad para crear una plantilla que no dependa de opciones
          pendientes.
        </small>
      )}
    </details>
  );
}
