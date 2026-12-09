import { useState } from "react";
import type { AppPreferences, MissionTemplate, QuestData } from "../../../shared/kernel/quest";
import { Button, Disclosure, FormGrid } from "../../../shared/ui";
type Value = Pick<MissionTemplate, "sessions" | "durationMin" | "durationMax" | "notes">;
export function MissionTemplateTools({
  data,
  value,
  onApply,
  onChange,
}: {
  data: QuestData;
  value: Value;
  onApply(value: Value): void;
  onChange(patch: Partial<AppPreferences>, message: string): void;
}) {
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const templates = data.preferences.missionTemplates ?? [];
  const template = templates.find(t => t.id === selected);
  return (
    <Disclosure
      label="Plantillas de planificación"
      icon="schedule"
      description="Aplicar o guardar un horario"
      value={templates.length}
    >
      <FormGrid>
        <label>
          Plantilla
          <select
            aria-label="Plantilla de misión"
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
            disabled={!template}
            onClick={() => {
              if (template) onApply(structuredClone(template));
            }}
          >
            Aplicar horario y objetivo
          </Button>{" "}
          <Button
            disabled={!template}
            onClick={() => {
              onChange(
                { missionTemplates: templates.filter(t => t.id !== selected) },
                "Plantilla eliminada."
              );
              setSelected("");
            }}
          >
            Eliminar plantilla
          </Button>
        </div>
        <label>
          Guardar como
          <input value={name} onChange={e => setName(e.target.value)} />
        </label>
        <Button
          disabled={
            !name.trim() ||
            !Number.isInteger(value.durationMin) ||
            !Number.isInteger(value.durationMax) ||
            value.durationMin < 10 ||
            value.durationMax > 600 ||
            value.durationMax < value.durationMin
          }
          onClick={() => {
            onChange(
              {
                missionTemplates: [
                  ...templates,
                  { ...structuredClone(value), id: crypto.randomUUID(), name: name.trim() },
                ],
              },
              "Plantilla guardada."
            );
            setName("");
          }}
        >
          Guardar plantilla
        </Button>
      </FormGrid>
    </Disclosure>
  );
}
