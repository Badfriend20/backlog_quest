import { useState } from "react";
import type { Access, Activity, Catalogs, Context, SpaceDocument } from "../domain/model";
import { emptyContextAdditions, previewContextAdditions } from "../application/core";
import type { ContextAdditions } from "../application/core";
import { id } from "../application/commands";
import { Button, Field } from "./primitives";
import { ContextFields } from "./core-shared";
import { AccessEditor } from "./detail-editors";
import { termsFor, lower } from "./labels";

export function useRunRelations(space: SpaceDocument, activity: Activity) {
  const [additions, setAdditions] = useState<ContextAdditions>(emptyContextAdditions);
  const [access, setAccess] = useState<Access>();
  const preview = previewContextAdditions(space, activity, additions);
  function extend(catalogs: Partial<Catalogs>, created?: Access) {
    setAdditions(old => {
      const next = { ...old.catalogs };
      for (const k of Object.keys(catalogs) as (keyof Catalogs)[])
        (next[k] as { id: string }[]) = [...(old.catalogs[k] ?? []), ...(catalogs[k] ?? [])];
      return { catalogs: next, accesses: created ? [...old.accesses, created] : old.accesses };
    });
  }
  return { ...preview, additions, access, setAccess, extend };
}
type Relations = ReturnType<typeof useRunRelations>;

export function RunAccessDraft({
  relations,
  busy,
  onSelect,
}: {
  relations: Relations;
  busy: boolean;
  onSelect: (id: string) => void;
}) {
  if (!relations.access) return null;
  return (
    <>
      <Button
        onClick={() => {
          if (window.confirm("¿Descartar este borrador de acceso?")) relations.setAccess(undefined);
        }}
      >
        ← Volver a la ejecución
      </Button>
      <p>El acceso y sus catálogos no se persisten hasta confirmar la ejecución.</p>
      <AccessEditor
        space={relations.space}
        busy={busy}
        access={relations.access}
        onSave={(access, catalogs) => {
          relations.extend(catalogs, access);
          onSelect(access.id);
          relations.setAccess(undefined);
        }}
      />
    </>
  );
}
export function RunRelationFields({
  relations,
  value,
  onChange,
  allowRetired,
}: {
  relations: Relations;
  value: Context;
  onChange: (v: Context) => void;
  allowRetired?: boolean;
}) {
  const v = termsFor(relations.space);
  const [resource, setResource] = useState("");
  const [environment, setEnvironment] = useState("");
  return (
    <>
      <ContextFields
        space={relations.space}
        activity={relations.activity}
        value={value}
        onChange={onChange}
        allowRetired={allowRetired}
      />
      <details>
        <summary>Crear relaciones en este borrador</summary>
        <Button onClick={() => relations.setAccess({ id: id(), availability: "unknown" })}>
          + {v.access}
        </Button>
        <Field label={"Nuevo " + lower(v.environment)}>
          <input value={environment} onChange={e => setEnvironment(e.target.value)} />
        </Field>
        <Button
          disabled={!environment.trim()}
          onClick={() => {
            const item = { id: id(), name: environment.trim() };
            relations.extend({ environments: [item] });
            onChange({ ...value, environmentId: item.id });
            setEnvironment("");
          }}
        >
          Agregar entorno al borrador
        </Button>
        <Field label={"Nuevo " + lower(v.resource)}>
          <input value={resource} onChange={e => setResource(e.target.value)} />
        </Field>
        <Button
          disabled={!resource.trim()}
          onClick={() => {
            const item = {
              id: id(),
              name: resource.trim(),
              priority: "normal" as const,
              ...(typeof value.environmentId === "string"
                ? { environmentIds: [value.environmentId] }
                : value.environmentId === null
                  ? { environmentIds: [] }
                  : {}),
            };
            relations.extend({ resources: [item] });
            onChange({ ...value, resourceId: item.id });
            setResource("");
          }}
        >
          Agregar recurso al borrador
        </Button>
        <small>
          Si seleccionaste un entorno, el nuevo recurso se vincula a él. Los recursos existentes no
          se modifican aquí.
        </small>
      </details>
      {(relations.additions.accesses.length > 0 ||
        Object.values(relations.additions.catalogs).some(x => x.length)) && (
        <p role="status">
          Relaciones nuevas en borrador; se guardan en la misma transacción que la ejecución.
          Cancelar no crea nada.
        </p>
      )}
    </>
  );
}
