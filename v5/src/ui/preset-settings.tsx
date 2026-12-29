import { useState } from "react";
import type {
  ActivityPreset,
  AccessPreset,
  AgendaPreset,
  SpaceDocument,
  Access,
} from "../domain/model";
import { saveAccessPreset, saveActivityPreset, deletePreset } from "../application/core";
import { saveAgendaPreset } from "../application/agenda";
import { id } from "../application/commands";
import { AccessEditor } from "./detail-editors";
import { Button, Dialog, Field } from "./primitives";
import { Check, PriorityField } from "./core-shared";
import type { StageProps } from "./core-shared";
type Draft =
  | { kind: "activities"; value: ActivityPreset }
  | { kind: "accesses"; value: AccessPreset }
  | { kind: "agendas"; value: AgendaPreset };
export function PresetSettings({
  space,
  commit,
  busy,
  error,
}: { space: SpaceDocument } & StageProps) {
  const [draft, setDraft] = useState<Draft>();
  const p = space.settings.presets ?? {};
  const items: Draft[] = [
    ...(p.activities ?? []).map(value => ({ kind: "activities" as const, value })),
    ...(p.accesses ?? []).map(value => ({ kind: "accesses" as const, value })),
    ...(p.agendas ?? []).map(value => ({ kind: "agendas" as const, value })),
  ];
  const names = { activities: "Actividad", accesses: "Acceso", agendas: "Agenda" };
  const close = () => setDraft(undefined);
  const rename = (name: string) =>
    setDraft(d => d && ({ ...d, value: { ...d.value, name } } as Draft));
  const patchActivity = (patch: Partial<ActivityPreset>) =>
    setDraft(d => (d?.kind === "activities" ? { ...d, value: { ...d.value, ...patch } } : d));
  return (
    <section className="panel">
      <h2 id="settings-presets" tabIndex={-1}>
        Plantillas
      </h2>
      <p>Reutiliza datos de captura, no ejecuciones, sesiones ni historial.</p>
      {items.length === 0 && (
        <p>
          Sin plantillas. También puedes guardarlas desde el detalle de una actividad, acceso o
          agenda.
        </p>
      )}
      {items.map(item => (
        <div className="result-row" key={item.value.id}>
          <span>
            {item.value.name} · {names[item.kind]}
          </span>
          <div className="actions">
            <Button onClick={() => setDraft(structuredClone(item))}>
              Editar {item.value.name}
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "¿Eliminar esta plantilla? Las actividades/planes ya creados no cambian."
                  )
                )
                  void commit(
                    w => deletePreset(w, item.kind, item.value.id),
                    "Plantilla eliminada."
                  );
              }}
            >
              Eliminar plantilla
            </Button>
          </div>
        </div>
      ))}
      <div className="actions">
        <Button
          onClick={() =>
            setDraft({
              kind: "activities",
              value: { id: id(), name: "", priority: "normal", parts: [], accessPresetIds: [] },
            })
          }
        >
          + Plantilla de actividad
        </Button>
        <Button
          onClick={() =>
            setDraft({
              kind: "accesses",
              value: { id: id(), name: "", access: { availability: "unknown" } },
            })
          }
        >
          + Plantilla de acceso
        </Button>
      </div>
      {draft && (
        <Dialog
          key={draft.value.id}
          title={"Plantilla de " + names[draft.kind].toLowerCase()}
          busy={busy}
          dirty
          onClose={close}
        >
          <Field label="Nombre de plantilla">
            <input value={draft.value.name} onChange={e => rename(e.target.value)} />
          </Field>
          {draft.kind === "accesses" ? (
            <AccessEditor
              space={space}
              busy={busy || !draft.value.name.trim()}
              access={{ ...draft.value.access, id: draft.value.id }}
              onSave={async (access: Access, additions) => {
                const { id: unusedId, retired: unusedRetired, ...value } = access;
                void unusedId;
                void unusedRetired;
                if (
                  draft.value.name.trim() &&
                  (await commit(
                    w =>
                      saveAccessPreset(
                        w,
                        { ...draft.value, name: draft.value.name.trim(), access: value },
                        additions
                      ),
                    "Plantilla guardada."
                  ))
                )
                  close();
              }}
            />
          ) : draft.kind === "activities" ? (
            <>
              <Field label="Tipo">
                <input
                  value={draft.value.kind ?? ""}
                  onChange={e => patchActivity({ kind: e.target.value })}
                />
              </Field>
              <PriorityField
                space={space}
                value={draft.value.priority ?? "normal"}
                onChange={priority => patchActivity({ priority })}
              />
              <Field label="Notas">
                <textarea
                  value={draft.value.notes ?? ""}
                  onChange={e => patchActivity({ notes: e.target.value })}
                />
              </Field>
              <Field label="Etiquetas separadas por coma">
                <input
                  value={(draft.value.tags ?? []).join(",")}
                  onChange={e => patchActivity({ tags: e.target.value.split(",") })}
                />
              </Field>
              <details>
                <summary>Partes de plantilla</summary>
                {(draft.value.parts ?? []).map((part, i) => (
                  <div className="inset" key={i}>
                    <Field label={"Parte " + (i + 1)}>
                      <input
                        value={part.title}
                        onChange={e =>
                          patchActivity({
                            parts: draft.value.parts?.map((x, j) =>
                              j === i ? { ...x, title: e.target.value } : x
                            ),
                          })
                        }
                      />
                    </Field>
                    <Field label="Tipo de parte">
                      <input
                        value={part.kind ?? ""}
                        onChange={e =>
                          patchActivity({
                            parts: draft.value.parts?.map((x, j) =>
                              j === i ? { ...x, kind: e.target.value } : x
                            ),
                          })
                        }
                      />
                    </Field>
                    <Field label="Notas de parte">
                      <textarea
                        value={part.notes ?? ""}
                        onChange={e =>
                          patchActivity({
                            parts: draft.value.parts?.map((x, j) =>
                              j === i ? { ...x, notes: e.target.value } : x
                            ),
                          })
                        }
                      />
                    </Field>
                    <Button
                      onClick={() =>
                        patchActivity({ parts: draft.value.parts?.filter((_, j) => i !== j) })
                      }
                    >
                      Quitar parte
                    </Button>
                  </div>
                ))}
                <Button
                  onClick={() =>
                    patchActivity({ parts: [...(draft.value.parts ?? []), { title: "" }] })
                  }
                >
                  Agregar parte de plantilla
                </Button>
              </details>
              <fieldset>
                <legend>Plantillas de acceso reutilizadas</legend>
                {(p.accesses ?? []).map(a => (
                  <Check
                    key={a.id}
                    label={a.name}
                    checked={draft.value.accessPresetIds?.includes(a.id) ?? false}
                    onChange={checked =>
                      patchActivity({
                        accessPresetIds: checked
                          ? [...(draft.value.accessPresetIds ?? []), a.id]
                          : draft.value.accessPresetIds?.filter(x => x !== a.id),
                      })
                    }
                  />
                ))}
              </fieldset>
              <Button
                variant="primary"
                disabled={
                  busy ||
                  !draft.value.name.trim() ||
                  !!draft.value.parts?.some(x => !x.title.trim())
                }
                onClick={async () => {
                  const value = {
                    ...draft.value,
                    name: draft.value.name.trim(),
                    tags: (draft.value.tags ?? []).map(x => x.trim()).filter(Boolean),
                    parts: (draft.value.parts ?? []).map(x => ({ ...x, title: x.title.trim() })),
                  };
                  if (await commit(w => saveActivityPreset(w, value), "Plantilla guardada."))
                    close();
                }}
              >
                Guardar plantilla
              </Button>
            </>
          ) : (
            <>
              <p>
                {draft.value.agenda.recurrences.length} recurrencias ·{" "}
                {draft.value.agenda.exceptions.length} excepciones. Para cambiar franjas y fechas,
                aplica y ajusta esta plantilla en el editor de agenda; allí puedes actualizarla
                explícitamente.
              </p>
              <Button
                disabled={busy || !draft.value.name.trim()}
                onClick={async () => {
                  if (
                    await commit(
                      w => saveAgendaPreset(w, { ...draft.value, name: draft.value.name.trim() }),
                      "Plantilla guardada."
                    )
                  )
                    close();
                }}
              >
                Guardar nombre
              </Button>
            </>
          )}
          {error}
        </Dialog>
      )}
    </section>
  );
}
