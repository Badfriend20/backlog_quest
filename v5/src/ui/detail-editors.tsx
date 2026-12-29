import { termsFor, lower } from "./labels";
import { CoverField } from "./cover-field";
import { useState } from "react";
import type {
  Access,
  Activity,
  Catalogs,
  Environment,
  Resource,
  Platform,
  Method,
  Part,
  Progress,
  SpaceDocument,
  Field as CustomField,
} from "../domain/model";
import { id } from "../application/commands";
import { Button, Field } from "./primitives";
import { Check, PriorityField, PolicyFields, accessName } from "./core-shared";
import type { ActivityMetadata } from "../application/core";
const optional = (v: string) => v.trim() || undefined;
export function MetadataEditor({
  space,
  activity,
  busy,
  onSave,
}: {
  space: SpaceDocument;
  activity: Activity;
  busy: boolean;
  onSave: (v: Partial<ActivityMetadata>) => void;
}) {
  const [draft, setDraft] = useState<ActivityMetadata>(activity),
    [tags, setTags] = useState((activity.tags ?? []).join(", "));
  const patch = (v: Partial<ActivityMetadata>) => setDraft(d => ({ ...d, ...v }));
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const {
          title,
          kind,
          cover,
          notes,
          priority,
          availability,
          availableFrom,
          repeatPreference,
          private: priv,
          favorite,
          dependencyIds,
          progress,
        } = draft;
        onSave({
          title,
          kind,
          cover,
          notes,
          priority,
          availability,
          availableFrom,
          repeatPreference,
          private: priv,
          favorite,
          dependencyIds,
          progress,
          tags: tags
            .split(",")
            .map(x => x.trim())
            .filter(Boolean),
        });
      }}
    >
      <Field label="Título">
        <input required value={draft.title} onChange={e => patch({ title: e.target.value })} />
      </Field>
      <Field label="Tipo / categoría">
        <input value={draft.kind ?? ""} onChange={e => patch({ kind: optional(e.target.value) })} />
      </Field>
      <CoverField value={draft.cover} onChange={value => patch({ cover: optional(value) })} />
      <Field label="Notas">
        <textarea value={draft.notes ?? ""} onChange={e => patch({ notes: e.target.value })} />
      </Field>
      <Field label="Etiquetas (separadas por coma)">
        <input value={tags} onChange={e => setTags(e.target.value)} />
      </Field>
      <PriorityField
        space={space}
        value={draft.priority}
        onChange={priority => patch({ priority })}
      />
      <Field label="Disponibilidad">
        <select
          value={draft.availability}
          onChange={e => patch({ availability: e.target.value as Activity["availability"] })}
        >
          <option value="unrestricted">Sin barrera registrada</option>
          <option value="blocked">Bloqueada</option>
          <option value="unknown">Por confirmar</option>
        </select>
      </Field>
      <Field label="Disponible a partir de">
        <input
          type="date"
          value={draft.availableFrom ?? ""}
          onChange={e => patch({ availableFrom: optional(e.target.value) })}
        />
      </Field>
      <Field label="Preferencia futura de repetición">
        <select
          value={draft.repeatPreference ?? "ask"}
          onChange={e =>
            patch({ repeatPreference: e.target.value as Activity["repeatPreference"] })
          }
        >
          <option value="ask">Preguntar</option>
          <option value="repeat">Repetir</option>
          <option value="later">Más adelante</option>
          <option value="stop">No repetir</option>
        </select>
      </Field>
      <Check
        label="Favorita"
        checked={!!draft.favorite}
        onChange={favorite => patch({ favorite })}
      />
      <Check label="Privada" checked={!!draft.private} onChange={v => patch({ private: v })} />
      <details>
        <summary>Dependencias ({draft.dependencyIds?.length ?? 0})</summary>
        <p>Solo se podrá iniciar después de acreditar esas actividades.</p>
        {space.activities
          .filter(
            a =>
              a.id !== activity.id &&
              (!a.private ||
                draft.dependencyIds?.includes(a.id) ||
                space.settings.hidePrivateByDefault === false)
          )
          .map(a => (
            <Check
              key={a.id}
              label={
                a.private && space.settings.hidePrivateByDefault !== false
                  ? "Dependencia privada vinculada"
                  : a.title
              }
              checked={!!draft.dependencyIds?.includes(a.id)}
              onChange={v =>
                patch({
                  dependencyIds: v
                    ? [...new Set([...(draft.dependencyIds ?? []), a.id])]
                    : (draft.dependencyIds?.filter(x => x !== a.id) ?? []),
                })
              }
            />
          ))}
      </details>
      {(space.settings.capabilities.includes("progress") || draft.progress) && (
        <ProgressEditor value={draft.progress} onChange={progress => patch({ progress })} />
      )}
      <Button variant="primary" type="submit" disabled={busy}>
        Guardar cambios
      </Button>
    </form>
  );
}
export function ProgressEditor({
  value,
  onChange,
}: {
  value: Progress | undefined;
  onChange: (p: Progress | undefined) => void;
}) {
  const v = value ?? {};
  const update = (p: Progress) => onChange(Object.keys(p).length ? p : undefined);
  return (
    <div className="inset">
      <Field label="Punto de progreso">
        <input
          value={v.checkpoint ?? ""}
          onChange={e => {
            const next = { ...v };
            if (e.target.value) next.checkpoint = e.target.value;
            else delete next.checkpoint;
            update(next);
          }}
        />
      </Field>
      <Check
        label="Registrar medida"
        checked={!!v.measure}
        onChange={checked => {
          const next = { ...v };
          if (checked) next.measure = { unit: "unidades" };
          else delete next.measure;
          update(next);
        }}
      />
      {v.measure && (
        <>
          <Field label="Unidad">
            <input
              value={v.measure.unit}
              onChange={e => update({ ...v, measure: { ...v.measure!, unit: e.target.value } })}
            />
          </Field>
          {(["current", "target"] as const).map(k => (
            <Field key={k} label={k === "current" ? "Valor actual" : "Objetivo"}>
              <input
                type="number"
                min="0"
                step="any"
                value={v.measure?.[k] ?? ""}
                onChange={e => {
                  const m = { ...v.measure! };
                  if (e.target.value === "") delete m[k];
                  else m[k] = Number(e.target.value);
                  update({ ...v, measure: m });
                }}
              />
            </Field>
          ))}
        </>
      )}
    </div>
  );
}
export function PartEditor({
  space,
  part,
  busy,
  onSave,
}: {
  space: SpaceDocument;
  part: Part;
  busy: boolean;
  onSave: (x: Part) => void;
}) {
  const [draft, setDraft] = useState(part);
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const next = { ...draft, title: draft.title.trim() };
        if (!next.kind?.trim()) delete next.kind;
        onSave(next);
      }}
    >
      <Field
        label={
          termsFor(space).part === "Parte"
            ? "Nombre de la parte"
            : `Nombre · ${termsFor(space).part}`
        }
      >
        <input
          required
          value={draft.title}
          onChange={e => setDraft({ ...draft, title: e.target.value })}
        />
      </Field>
      <Field label="Tipo">
        <input
          value={draft.kind ?? ""}
          onChange={e => setDraft({ ...draft, kind: e.target.value })}
        />
      </Field>
      <Field label="Notas">
        <textarea
          value={draft.notes ?? ""}
          onChange={e => setDraft({ ...draft, notes: e.target.value })}
        />
      </Field>
      <Check
        label="Retirada de nuevas selecciones"
        checked={!!draft.retired}
        onChange={retired => setDraft({ ...draft, retired })}
      />
      <Button variant="primary" type="submit" disabled={busy}>
        Guardar {lower(termsFor(space).part)}
      </Button>
    </form>
  );
}
export function AccessEditor({
  space,
  access,
  busy,
  onSave,
}: {
  space: SpaceDocument;
  access: Access;
  busy: boolean;
  onSave: (v: Access, additions: Partial<Catalogs>) => void;
}) {
  const [draft, setDraft] = useState(structuredClone(access)),
    [additions, setAdditions] = useState<Catalogs>({
      resources: [],
      environments: [],
      platforms: [],
      accessMethods: [],
      slots: [],
    });
  const [newPlatform, setPlatform] = useState(""),
    [newMethod, setMethod] = useState(""),
    [newResource, setResource] = useState(""),
    [newEnv, setEnv] = useState(""),
    [inventory, setInventory] = useState<string[]>([]);
  const temp = {
    ...space,
    catalogs: {
      resources: [...space.catalogs.resources, ...additions.resources],
      environments: [...space.catalogs.environments, ...additions.environments],
      platforms: [...space.catalogs.platforms, ...additions.platforms],
      accessMethods: [...space.catalogs.accessMethods, ...additions.accessMethods],
      slots: space.catalogs.slots,
    },
  };
  const update = (p: Partial<Access>) => setDraft(d => ({ ...d, ...p }));
  function choose(k: "platformId" | "methodId", v: string) {
    const d = { ...draft };
    if (v) d[k] = v;
    else delete d[k];
    setDraft(d);
  }
  function addP(kind: "platforms" | "accessMethods", name: string) {
    if (!name.trim()) return;
    const item: Platform | Method = { id: id(), name: name.trim() };
    setAdditions(x => ({ ...x, [kind]: [...x[kind], item] }));
    choose(kind === "platforms" ? "platformId" : "methodId", item.id);
    if (kind === "platforms") setPlatform("");
    else setMethod("");
  }
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const v = { ...draft };
        for (const k of ["label", "edition"] as const) if (!v[k]?.trim()) delete v[k];
        onSave(v, additions);
      }}
    >
      <Field label={`Nombre del ${lower(termsFor(space).access)} (opcional)`}>
        <input value={draft.label ?? ""} onChange={e => update({ label: e.target.value })} />
      </Field>
      <Field label={termsFor(space).platform}>
        <select value={draft.platformId ?? ""} onChange={e => choose("platformId", e.target.value)}>
          <option value="">Sin plataforma</option>
          {temp.catalogs.platforms
            .filter(x => !x.retired || x.id === draft.platformId)
            .map(x => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
        </select>
      </Field>
      <details>
        <summary>+ Nueva {lower(termsFor(space).platform)} en este borrador</summary>
        <Field label={`Nombre de la ${lower(termsFor(space).platform)}`}>
          <input value={newPlatform} onChange={e => setPlatform(e.target.value)} />
        </Field>
        <Button onClick={() => addP("platforms", newPlatform)}>
          Agregar {lower(termsFor(space).platform)}
        </Button>
      </details>
      <Field label={termsFor(space).accessMethod}>
        <select value={draft.methodId ?? ""} onChange={e => choose("methodId", e.target.value)}>
          <option value="">Sin método</option>
          {temp.catalogs.accessMethods
            .filter(x => !x.retired || x.id === draft.methodId)
            .map(x => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
        </select>
      </Field>
      <details>
        <summary>+ Nuevo método en este borrador</summary>
        <Field label="Nombre del método">
          <input value={newMethod} onChange={e => setMethod(e.target.value)} />
        </Field>
        <Button onClick={() => addP("accessMethods", newMethod)}>Agregar método</Button>
      </details>
      <Field label="Edición">
        <input value={draft.edition ?? ""} onChange={e => update({ edition: e.target.value })} />
      </Field>
      <Field label={`Disponibilidad del ${lower(termsFor(space).access)}`}>
        <select
          value={draft.availability}
          onChange={e => update({ availability: e.target.value as Access["availability"] })}
        >
          <option value="available">Disponible</option>
          <option value="wanted">Deseado</option>
          <option value="unknown">Por confirmar</option>
          <option value="unavailable">No disponible</option>
        </select>
      </Field>
      <Check label="Retirado" checked={!!draft.retired} onChange={retired => update({ retired })} />
      <Field label="Notas">
        <textarea value={draft.notes ?? ""} onChange={e => update({ notes: e.target.value })} />
      </Field>
      <details>
        <summary>Compatibilidad y excepciones</summary>
        <p>
          Las reglas usan el equipo físico y entorno, sin duplicar el acceso por sistema operativo.
        </p>
        <details>
          <summary>Crear recurso o entorno en el borrador</summary>
          <Field label={`Nombre del nuevo ${lower(termsFor(space).environment)}`}>
            <input value={newEnv} onChange={e => setEnv(e.target.value)} />
          </Field>
          <Button
            onClick={() => {
              if (!newEnv.trim()) return;
              const v: Environment = { id: id(), name: newEnv.trim() };
              setAdditions(x => ({ ...x, environments: [...x.environments, v] }));
              setInventory(x => [...x, v.id]);
              setEnv("");
            }}
          >
            Agregar entorno
          </Button>
          <Field label={`Nombre del nuevo ${lower(termsFor(space).resource)}`}>
            <input value={newResource} onChange={e => setResource(e.target.value)} />
          </Field>
          {temp.catalogs.environments
            .filter(x => !x.retired)
            .map(x => (
              <Check
                key={x.id}
                label={x.name}
                checked={inventory.includes(x.id)}
                onChange={v =>
                  setInventory(old => (v ? [...old, x.id] : old.filter(i => i !== x.id)))
                }
              />
            ))}
          <Button
            onClick={() => {
              if (!newResource.trim()) return;
              const r: Resource = {
                id: id(),
                name: newResource.trim(),
                priority: "normal",
                ...(inventory.length ? { environmentIds: [...inventory] } : {}),
              };
              setAdditions(x => ({ ...x, resources: [...x.resources, r] }));
              setResource("");
              setInventory([]);
            }}
          >
            Agregar recurso
          </Button>
        </details>
        <PolicyFields
          space={temp}
          value={draft.compatibility}
          inherit
          onChange={v => {
            const d = { ...draft };
            if (v) d.compatibility = v;
            else delete d.compatibility;
            setDraft(d);
          }}
        />
      </details>
      {Object.values(additions).some(x => x.length > 0) && (
        <p role="status">
          Se guardarán juntos con este acceso:{" "}
          {Object.values(additions)
            .flat()
            .map(x => x.name)
            .join(" · ")}
          . Cancelar no crea nada.
        </p>
      )}
      <Button variant="primary" type="submit" disabled={busy}>
        Guardar {lower(termsFor(space).access)}
      </Button>
    </form>
  );
}
export function FieldEditor({
  field,
  busy,
  onSave,
}: {
  field: CustomField;
  busy: boolean;
  onSave: (v: CustomField) => void;
}) {
  const [label, setLabel] = useState(field.label),
    [kind, setKind] = useState<CustomField["type"]>(field.type),
    [value, setValue] = useState(String(field.value)),
    [options, setOptions] = useState(field.type === "select" ? field.options.join(",") : "");
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const base = { id: field.id, label: label.trim() };
        const x: CustomField =
          kind === "number"
            ? { ...base, type: kind, value: Number(value) }
            : kind === "boolean"
              ? { ...base, type: kind, value: value === "true" }
              : kind === "select"
                ? {
                    ...base,
                    type: kind,
                    value,
                    options: [
                      ...new Set(
                        options
                          .split(",")
                          .map(x => x.trim())
                          .filter(Boolean)
                      ),
                    ],
                  }
                : { ...base, type: kind, value };
        onSave(x);
      }}
    >
      <Field label="Nombre del campo">
        <input required value={label} onChange={e => setLabel(e.target.value)} />
      </Field>
      <Field label="Tipo de dato">
        <select
          value={kind}
          onChange={e => {
            setKind(e.target.value as typeof kind);
            setValue("");
          }}
        >
          {["text", "number", "date", "boolean", "select"].map(k => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      {kind === "select" && (
        <Field label="Opciones separadas por coma">
          <input value={options} onChange={e => setOptions(e.target.value)} />
        </Field>
      )}
      <Field label="Valor">
        {kind === "boolean" ? (
          <select value={value} onChange={e => setValue(e.target.value)}>
            <option value="false">No</option>
            <option value="true">Sí</option>
          </select>
        ) : kind === "select" ? (
          <select value={value} onChange={e => setValue(e.target.value)}>
            <option value="">Elegir…</option>
            {options
              .split(",")
              .map(x => x.trim())
              .filter(Boolean)
              .map(x => (
                <option key={x}>{x}</option>
              ))}
          </select>
        ) : (
          <input
            type={kind === "number" ? "number" : kind === "date" ? "date" : "text"}
            value={value}
            onChange={e => setValue(e.target.value)}
          />
        )}
      </Field>
      <Button variant="primary" type="submit" disabled={busy}>
        Guardar campo
      </Button>
    </form>
  );
}
export function AccessCaption({ space, access }: { space: SpaceDocument; access: Access }) {
  return (
    <>
      <strong>{accessName(space, access)}</strong>
      <small>
        {
          {
            available: "Disponible",
            wanted: "Deseado",
            unknown: "Por confirmar",
            unavailable: "No disponible",
          }[access.availability]
        }
        {access.retired ? " · Retirado" : ""}
      </small>
    </>
  );
}
