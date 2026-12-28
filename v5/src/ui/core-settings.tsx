import { useState } from "react";
import type { SpaceDocument, Vocabulary, Priority } from "../domain/model";
import { editSettings } from "../application/core";
import { Button, Field } from "./primitives";
import { priorityKeys, priorityName, Check } from "./core-shared";
import type { StageProps } from "./core-shared";
import { defaultVocabulary, termsFor } from "./labels";
const fields = Object.entries(defaultVocabulary) as [keyof Vocabulary, string][];
const reserved = new Set<keyof Vocabulary>([
  "mission",
  "missions",
  "statusSecondary",
  "statusRepeating",
]);
export function CoreSettings({ space, commit, busy }: { space: SpaceDocument } & StageProps) {
  const [vocab, setVocab] = useState(space.settings.vocabulary ?? {}),
    [priority, setPriority] = useState(space.settings.priorityDisplay ?? {});
  const defaults = termsFor({ ...space, settings: { ...space.settings, vocabulary: undefined } });
  return (
    <section className="panel">
      <h2>Lenguaje del espacio</h2>
      <Check
        label="Ocultar actividades privadas por defecto"
        disabled={busy}
        checked={space.settings.hidePrivateByDefault ?? true}
        onChange={hidePrivateByDefault =>
          void commit(w => editSettings(w, { hidePrivateByDefault }))
        }
      />
      <details>
        <summary>Personalizar términos</summary>
        <form
          onSubmit={e => {
            e.preventDefault();
            const vocabulary = Object.fromEntries(
              Object.entries(vocab)
                .filter(([, v]) => v?.trim())
                .map(([k, v]) => [k, v!.trim()])
            ) as Vocabulary;
            void commit(w => editSettings(w, { vocabulary }), "Vocabulario guardado.");
          }}
        >
          {fields
            .filter(([k]) => !reserved.has(k))
            .map(([k, label]) => (
              <Field key={k} label={k === "collection" ? "Colección" : label}>
                <input
                  value={vocab[k] ?? ""}
                  placeholder={defaults[k]}
                  onChange={e => setVocab(x => ({ ...x, [k]: e.target.value }))}
                />
              </Field>
            ))}
          <p>
            Los términos de planificación se conservan y se editarán desde esa sección cuando esté
            disponible.
          </p>
          <Button variant="primary" type="submit" disabled={busy}>
            Guardar vocabulario
          </Button>
        </form>
      </details>
      <details>
        <summary>Etiquetas de prioridad</summary>
        <form
          onSubmit={e => {
            e.preventDefault();
            const clean = { ...priority };
            for (const k of priorityKeys) if (!clean[k]?.label.trim()) delete clean[k];
            void commit(
              w => editSettings(w, { priorityDisplay: clean }),
              "Etiquetas de prioridad guardadas."
            );
          }}
        >
          {priorityKeys.map((k: Priority) => (
            <Field key={k} label={priorityName(space, k)}>
              <input
                value={priority[k]?.label ?? ""}
                placeholder={priorityName(space, k)}
                onChange={e =>
                  setPriority(x => ({ ...x, [k]: { ...x[k], label: e.target.value } }))
                }
              />
            </Field>
          ))}
          <Button variant="primary" type="submit" disabled={busy}>
            Guardar etiquetas
          </Button>
        </form>
      </details>
    </section>
  );
}
