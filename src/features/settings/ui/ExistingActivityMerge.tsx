import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import { normalize } from "../../../shared/kernel/questSelectors";
import {
  MERGE_FIELDS,
  mergeExistingActivity,
  type MergeChoice,
  type MergePlan,
} from "../../../shared/kernel/mergeExistingActivity";
import { Button } from "../../../shared/ui";
const labels = {
  notes: "Notas",
  tags: "Etiquetas",
  goals: "Objetivos",
  customFields: "Campos personalizados",
  measuredProgress: "Progreso cuantificable",
  sessions: "Sesiones realizadas",
  contents: "Contenidos",
  copies: "Modalidades",
  playthroughs: "Recorridos cerrados",
};
export function ExistingActivityMerge({
  current,
  incoming,
  onMerge,
}: {
  current: QuestData;
  incoming: QuestData;
  onMerge(data: QuestData): boolean | void;
}) {
  const matches = incoming.games.filter(item =>
    current.games.some(
      existing => existing.id === item.id && normalize(existing.title) === normalize(item.title)
    )
  );
  const [id, setId] = useState("");
  const [plan, setPlan] = useState<MergePlan>({});
  const [error, setError] = useState("");
  const source = matches.find(item => item.id === id);
  const destination = current.games.find(item => item.id === id);
  if (!matches.length) return null;
  return (
    <details className="settings-disclosure">
      <summary>Combinar datos de una actividad existente ({matches.length})</summary>
      <p>
        Elige por campo. Las relaciones existentes no se reemplazan; puedes agregar modalidades,
        contenidos y recorridos cerrados sin duplicar sus identificadores.
      </p>
      <label>
        Actividad
        <select
          value={id}
          onChange={event => {
            setId(event.target.value);
            setPlan({});
            setError("");
          }}
        >
          <option value="">Seleccionar</option>
          {matches.map(item => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      {source &&
        destination &&
        MERGE_FIELDS.map(field => (
          <section key={field}>
            <h4>{labels[field]}</h4>
            <details>
              <summary>Comparar local / respaldo</summary>
              <p>Local</p>
              <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {JSON.stringify(destination[field] ?? null, null, 2)}
              </pre>
              <p>Respaldo</p>
              <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {JSON.stringify(source[field] ?? null, null, 2)}
              </pre>
            </details>
            <select
              aria-label={labels[field]}
              value={plan[field] ?? "keep"}
              onChange={event =>
                setPlan(previous => ({ ...previous, [field]: event.target.value as MergeChoice }))
              }
            >
              <option value="keep">Conservar local</option>
              {!["contents", "copies", "playthroughs"].includes(field) && (
                <option value="incoming">Usar respaldo</option>
              )}
              {!["notes", "measuredProgress"].includes(field) && (
                <option value="append">Agregar nuevos, conservar coincidencias</option>
              )}
            </select>
          </section>
        ))}
      <Button
        disabled={!source || !Object.values(plan).some(value => value !== "keep")}
        onClick={() => {
          try {
            if (onMerge(mergeExistingActivity(current, incoming, id, plan)) === false)
              setError("No se pudo guardar la fusión.");
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : "No se pudo combinar.");
          }
        }}
      >
        Aplicar fusión seleccionada
      </Button>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
