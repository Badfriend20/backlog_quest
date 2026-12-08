import { useState } from "react";
import type { Activity, ActivityField, ActivityFieldType } from "../../../shared/kernel/quest";
import { validActivityField } from "../../../shared/kernel/measuredActivity";
import { Button, CardSurface, FormGrid } from "../../../shared/ui";

const types: { value: ActivityFieldType; label: string }[] = [
  { value: "text", label: "Texto" },
  { value: "number", label: "Número" },
  { value: "date", label: "Fecha" },
  { value: "boolean", label: "Sí / no" },
  { value: "select", label: "Selección" },
];

function displayValue(item: ActivityField) {
  if (item.type !== "boolean") return item.value;
  return item.value === "true" ? "Sí" : "No";
}

export function TypedActivityFields({
  game,
  onSave,
}: {
  game: Activity;
  onSave(game: Activity): void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [type, setType] = useState<ActivityFieldType>("text");
  const [value, setValue] = useState("");
  const [optionsText, setOptionsText] = useState("");
  const fields = game.customFields ?? [];
  const options = [
    ...new Set(
      optionsText
        .split("\n")
        .map(option => option.trim())
        .filter(Boolean)
    ),
  ];
  const draft: ActivityField = {
    id: editing ?? "new",
    label: label.trim(),
    value: value.trim(),
    type,
    ...(type === "select" ? { options } : {}),
  };
  function reset() {
    setEditing(null);
    setLabel("");
    setType("text");
    setValue("");
    setOptionsText("");
  }
  return (
    <CardSurface>
      <h3>Campos personalizados</h3>
      {fields.map(item => (
        <div key={item.id}>
          <strong>{item.label}:</strong> {displayValue(item)}{" "}
          <Button
            size="compact"
            onClick={() => {
              setEditing(item.id);
              setLabel(item.label);
              setType(item.type ?? "text");
              setValue(item.value);
              setOptionsText(item.options?.join("\n") ?? "");
            }}
          >
            Editar campo
          </Button>
          <Button
            size="compact"
            onClick={() => {
              onSave({ ...game, customFields: fields.filter(entry => entry.id !== item.id) });
              if (editing === item.id) reset();
            }}
          >
            Quitar
          </Button>
        </div>
      ))}
      <FormGrid>
        <label>
          Nombre
          <input value={label} onChange={event => setLabel(event.target.value)} />
        </label>
        <label>
          Tipo de campo
          <select
            aria-label="Tipo de campo"
            value={type}
            onChange={event => {
              setType(event.target.value as ActivityFieldType);
              setValue(event.target.value === "boolean" ? "false" : "");
            }}
          >
            {types.map(item => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        {type === "select" && (
          <label>
            Opciones (una por línea)
            <textarea value={optionsText} onChange={event => setOptionsText(event.target.value)} />
          </label>
        )}
        <label>
          Valor
          {type === "boolean" || type === "select" ? (
            <select
              aria-label="Valor"
              value={value}
              onChange={event => setValue(event.target.value)}
            >
              <option value="">Seleccionar</option>
              {type === "boolean" ? (
                <>
                  <option value="true">Sí</option>
                  <option value="false">No</option>
                </>
              ) : (
                options.map(option => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))
              )}
            </select>
          ) : (
            <input
              type={type}
              step={type === "number" ? "any" : undefined}
              value={value}
              onChange={event => setValue(event.target.value)}
            />
          )}
        </label>
        <Button
          disabled={!validActivityField(draft) || (type === "text" && !draft.value)}
          onClick={() => {
            const field = { ...draft, id: editing ?? crypto.randomUUID() };
            onSave({
              ...game,
              customFields: editing
                ? fields.map(item => (item.id === editing ? field : item))
                : [...fields, field],
            });
            reset();
          }}
        >
          {editing ? "Guardar campo" : "Agregar campo"}
        </Button>
        {editing && <Button onClick={reset}>Cancelar edición</Button>}
      </FormGrid>
    </CardSurface>
  );
}
