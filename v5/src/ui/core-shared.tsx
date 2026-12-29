import { termsFor } from "./labels";
import type { ReactNode } from "react";
import type {
  Activity,
  Context,
  Access,
  SpaceDocument,
  Priority,
  Rule,
  PlatformPolicy,
  AccessPolicy,
} from "../domain/model";
import type { Workspace, WorkspaceContent } from "../application/workspace";
import { Button, Field } from "./primitives";
import { priorities } from "./labels";
export type Commit = (fn: (w: Workspace) => WorkspaceContent, success?: string) => Promise<boolean>;
export type StageProps = { commit: Commit; busy: boolean; error: ReactNode };
export const priorityKeys = Object.keys(priorities) as Priority[];
export const priorityName = (s: SpaceDocument, p: Priority) =>
  s.settings.priorityDisplay?.[p]?.label ?? priorities[p];
export const accessName = (s: SpaceDocument, a: Access) => {
  const method = s.catalogs.accessMethods.find(p => p.id === a.methodId);
  return (
    a.label ||
    [
      s.catalogs.platforms.find(p => p.id === a.platformId)?.name,
      method?.hideLabel ? undefined : (method?.displayLabel ?? method?.name),
      a.edition,
    ]
      .filter(Boolean)
      .join(" · ") ||
    "Acceso sin nombre"
  );
};
export const axisValue = (v: string | null | undefined) =>
  v === null ? "@none" : v === undefined ? "@unknown" : v;
export const decodeAxis = (v: string): string | null | undefined =>
  v === "@none" ? null : v === "@unknown" ? undefined : v;
export function setAxis(c: Context, key: keyof Context, v: string): Context {
  const next = { ...c },
    value = decodeAxis(v);
  if (value === undefined) delete next[key];
  else next[key] = value;
  return next;
}
export function AxisSelect({
  label,
  value,
  items,
  onChange,
  unknown = "Sin registrar",
  none = "No aplica",
  allowRetired = false,
}: {
  label: string;
  value: string | null | undefined;
  items: { id: string; name: string; retired?: boolean }[];
  onChange: (v: string) => void;
  unknown?: string;
  none?: string;
  allowRetired?: boolean;
}) {
  return (
    <Field label={label}>
      <select value={axisValue(value)} onChange={e => onChange(e.target.value)}>
        <option value="@unknown">{unknown}</option>
        <option value="@none">{none}</option>
        {typeof value === "string" && !items.some(x => x.id === value) && (
          <option value={value}>Referencia histórica ({value})</option>
        )}
        {items
          .filter(x => allowRetired || !x.retired || x.id === value)
          .map(x => (
            <option key={x.id} value={x.id}>
              {x.name}
              {x.retired ? " (retirado)" : ""}
            </option>
          ))}
      </select>
    </Field>
  );
}
export function ContextFields({
  space,
  activity,
  value,
  onChange,
  allowRetired = false,
}: {
  space: SpaceDocument;
  activity: Activity;
  value: Context;
  onChange: (v: Context) => void;
  allowRetired?: boolean;
}) {
  return (
    <div className="fields">
      <AxisSelect
        allowRetired={allowRetired}
        label={termsFor(space).access}
        value={value.accessId}
        items={activity.accesses.map(x => ({
          id: x.id,
          name: accessName(space, x),
          retired: x.retired,
        }))}
        onChange={v => onChange(setAxis(value, "accessId", v))}
      />
      <AxisSelect
        allowRetired={allowRetired}
        label={termsFor(space).resource}
        value={value.resourceId}
        items={space.catalogs.resources}
        onChange={v => onChange(setAxis(value, "resourceId", v))}
      />
      <AxisSelect
        allowRetired={allowRetired}
        label={termsFor(space).environment}
        value={value.environmentId}
        items={space.catalogs.environments}
        onChange={v => onChange(setAxis(value, "environmentId", v))}
      />
    </div>
  );
}
export function PriorityField({
  space,
  value,
  onChange,
}: {
  space: SpaceDocument;
  value: Priority;
  onChange: (p: Priority) => void;
}) {
  return (
    <Field label="Prioridad">
      <select value={value} onChange={e => onChange(e.target.value as Priority)}>
        {priorityKeys.map(k => (
          <option key={k} value={k}>
            {priorityName(space, k)}
          </option>
        ))}
      </select>
    </Field>
  );
}
export function PolicyFields({
  space,
  value,
  onChange,
  inherit = false,
}: {
  space: SpaceDocument;
  value: AccessPolicy | PlatformPolicy | undefined;
  onChange: (v: AccessPolicy | undefined) => void;
  inherit?: boolean;
}) {
  const defaultValue = value?.default ?? (inherit ? "inherit" : "unknown"),
    rules = value?.rules ?? [];
  const change = (rule: Rule, index: number) =>
    onChange({ default: defaultValue, rules: rules.map((r, i) => (i === index ? rule : r)) });
  return (
    <div className="fields">
      <Field
        label="Compatibilidad por defecto"
        hint="Una regla específica tiene prioridad. Desconocida no significa permitida."
      >
        <select
          value={value ? defaultValue : "@absent"}
          onChange={e =>
            onChange(
              e.target.value === "@absent"
                ? undefined
                : { default: e.target.value as AccessPolicy["default"], rules }
            )
          }
        >
          <option value="@absent">Sin política registrada</option>
          {inherit && <option value="inherit">Heredar plataforma</option>}
          <option value="unknown">Desconocida</option>
          <option value="allow">Permitir</option>
          <option value="deny">Denegar</option>
        </select>
      </Field>
      {rules.map((r, i) => (
        <div className="inset" key={i}>
          <strong>Regla {i + 1}</strong>
          <AxisSelect
            label={`${termsFor(space).resource} de la regla`}
            unknown="Cualquier recurso"
            value={r.match.resourceId}
            items={space.catalogs.resources}
            onChange={v => {
              const match = { ...r.match };
              const d = decodeAxis(v);
              if (d === undefined) delete match.resourceId;
              else match.resourceId = d;
              change({ ...r, match }, i);
            }}
          />
          <AxisSelect
            label={`${termsFor(space).environment} de la regla`}
            unknown="Cualquier entorno"
            value={r.match.environmentId}
            items={space.catalogs.environments}
            onChange={v => {
              const match = { ...r.match };
              const d = decodeAxis(v);
              if (d === undefined) delete match.environmentId;
              else match.environmentId = d;
              change({ ...r, match }, i);
            }}
          />
          <Field label="Efecto">
            <select
              value={r.effect}
              onChange={e => change({ ...r, effect: e.target.value as Rule["effect"] }, i)}
            >
              <option value="allow">Permitir</option>
              <option value="deny">Denegar</option>
            </select>
          </Field>
          {Object.keys(r.match).length === 0 && (
            <p role="alert">
              Elige al menos un eje; si es una regla general, usa el valor por defecto.
            </p>
          )}
          <Button
            variant="danger"
            onClick={() =>
              onChange({ default: defaultValue, rules: rules.filter((_, n) => n !== i) })
            }
          >
            Quitar regla
          </Button>
        </div>
      ))}
      <Button
        onClick={() =>
          onChange({ default: defaultValue, rules: [...rules, { match: {}, effect: "allow" }] })
        }
      >
        + Regla específica
      </Button>
    </div>
  );
}
export function Check({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={e => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}
