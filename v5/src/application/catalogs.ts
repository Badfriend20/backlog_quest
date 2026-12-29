import type {
  Catalogs,
  Context,
  Rule,
  SpaceDocument,
  Access,
  AccessPreset,
  Agenda,
  Snapshot,
  Platform,
  Resource,
  Slot,
  Environment,
  Method,
} from "../domain/model";
import { canUse, contextEligibility } from "../domain/compatibility";
import { validateDocument } from "../domain/validate";
import { editActive } from "./core";
import { invalid } from "./commands";
import type { Workspace } from "./workspace";
import { activeSpace, WorkspaceError } from "./workspace";

export type CatalogKey = keyof Catalogs;
export type CatalogItem = Resource | Environment | Platform | Method | Slot;
export const catalogLabels: Record<CatalogKey, string> = {
  resources: "Recursos físicos",
  environments: "Entornos",
  platforms: "Plataformas",
  accessMethods: "Métodos de acceso",
  slots: "Franjas",
};
const fieldFor: Record<
  CatalogKey,
  "resourceId" | "environmentId" | "platformId" | "methodId" | "slotId"
> = {
  resources: "resourceId",
  environments: "environmentId",
  platforms: "platformId",
  accessMethods: "methodId",
  slots: "slotId",
};
type RefClass = "structural" | "future" | "open" | "historical";
type Reference = {
  category: RefClass;
  label: string;
  replace: (target?: string) => void;
  context?: { activityId: string; value: Context };
};
const unique = <T>(a: T[]) => [...new Set(a)];
const items = (s: SpaceDocument, key: CatalogKey) => s.catalogs[key] as CatalogItem[];
const named = (s: SpaceDocument, key: CatalogKey, i: string) =>
  items(s, key).find(x => x.id === i) ?? invalid("El elemento de catálogo ya no existe.");
export const saveCatalog = (
  w: Workspace,
  key: CatalogKey,
  item: CatalogItem,
  additions: Partial<Catalogs> = {}
) =>
  editActive(w, s => {
    for (const k of Object.keys(additions) as CatalogKey[])
      (s.catalogs[k] as CatalogItem[]).push(...(additions[k] ?? []));
    const list = items(s, key),
      i = list.findIndex(x => x.id === item.id);
    const v = { ...item, name: item.name.trim() };
    if (!v.name) invalid("Escribe un nombre.");
    if (i < 0) list.push(v);
    else list[i] = v;
  });
function references(s: SpaceDocument, key: CatalogKey, source: string): Reference[] {
  const field = fieldFor[key];
  const refs: Reference[] = [];
  const prop = (
    o: object,
    k: string,
    category: RefClass,
    label: string,
    context?: Reference["context"],
    remove?: () => void
  ) => {
    const row = o as Record<string, unknown>;
    if (row[k] !== source) return;
    refs.push({
      category,
      label,
      context,
      replace: to => {
        if (to !== undefined) row[k] = to;
        else if (remove) remove();
        else delete row[k];
      },
    });
  };
  const arr = (row: object, k: string, category: RefClass, label: string) => {
    const o = row as Record<string, unknown>,
      values = o[k];
    if (!Array.isArray(values) || !values.includes(source)) return;
    refs.push({
      category,
      label,
      replace: to => {
        o[k] = unique((o[k] as string[]).flatMap(x => (x === source ? (to ? [to] : []) : [x])));
        if (k === "environmentIds" && !to && (o[k] as string[]).length === 0) delete o[k];
      },
    });
  };
  const ctx = (c: Context, category: RefClass, label: string, aid: string) => {
    if (key === "resources" || key === "environments")
      prop(c, field, category, label, { activityId: aid, value: c });
  };
  const policy = (p: { rules?: Rule[] } | undefined, label: string) => {
    if ((key !== "resources" && key !== "environments") || !p?.rules) return;
    for (const r of p.rules)
      prop(r.match, field, "structural", label, undefined, () => {
        p.rules = p.rules!.filter(x => x !== r);
      });
  };
  const access = (a: Access | AccessPreset["access"], label: string) => {
    if (key === "platforms" || key === "accessMethods") prop(a, field, "structural", label);
    policy(a.compatibility, label + " · regla de acceso");
  };
  const agenda = (a: Agenda | undefined, category: RefClass, label: string) => {
    if (!a || key !== "slots") return;
    for (const r of a.recurrences)
      prop(r, field, category, label + " · recurrencia", undefined, () => {
        a.recurrences = a.recurrences.filter(x => x !== r);
      });
    for (const r of a.exceptions)
      prop(r, field, category, label + " · excepción", undefined, () => {
        a.exceptions = a.exceptions.filter(x => x !== r);
      });
  };
  const snapshot = (a: Snapshot | undefined, label: string) => {
    if (key === "slots")
      for (const x of a?.slotNames ?? []) prop(x, field, "historical", label + " · etiqueta");
  };
  if (key === "environments")
    for (const r of s.catalogs.resources)
      arr(r, "environmentIds", "structural", r.name + " · inventario");
  for (const p of s.catalogs.platforms) policy(p.compatibility, p.name + " · regla de plataforma");
  for (const a of s.activities) {
    const hidden = a.private && s.settings.hidePrivateByDefault !== false;
    const title = hidden ? "Actividad privada" : a.title;
    for (const x of a.accesses)
      access(x, title + " · acceso" + (hidden ? "" : " " + (x.label ?? x.id)));
    for (const x of a.executions) {
      const category =
        x.state === "closed" ? "historical" : x.state === "planned" ? "future" : "open";
      const label = title + " · " + x.state + (hidden ? "" : " " + (x.label ?? x.id));
      ctx(x.context, category, label, a.id);
      agenda(x.agenda, x.state === "closed" ? "historical" : "future", label);
      snapshot(x.snapshot, label);
      for (const seg of x.previousContexts) {
        ctx(seg.context, "historical", label + " · contexto anterior", a.id);
        snapshot(seg.snapshot, label);
      }
    }
    for (const x of a.sessions) {
      if (x.context) ctx(x.context, "historical", title + " · sesión", a.id);
      snapshot(x.snapshot, title + " · sesión");
    }
  }
  for (const q of s.planning.queue) {
    const a = s.activities.find(a => a.id === q.activityId);
    const title =
      a?.private && s.settings.hidePrivateByDefault !== false
        ? "Actividad privada"
        : (a?.title ?? "Actividad");
    if (q.assignment?.context)
      ctx(q.assignment.context, "future", title + " · asignación", q.activityId);
    if (key === "slots") prop(q, "preferredSlotId", "future", title + " · franja preferida");
  }
  for (const p of s.settings.presets?.accesses ?? [])
    access(p.access, p.name + " · plantilla de acceso");
  for (const p of s.settings.presets?.agendas ?? [])
    agenda(p.agenda, "structural", p.name + " · plantilla de agenda");
  if (key === "slots")
    for (const p of s.settings.planning?.slotProfiles ?? [])
      arr(p, "slotIds", "structural", p.name + " · perfil de franjas");
  if (key === "resources" || key === "environments" || key === "platforms")
    for (const v of s.settings.savedViews ?? [])
      prop(v.filters, field, "structural", v.name + " · filtro");
  return refs;
}
function normalizeRules(s: SpaceDocument, resolve: boolean) {
  const policies = [
    ...s.catalogs.platforms.map(p => p.compatibility),
    ...s.activities.flatMap(a => a.accesses.map(x => x.compatibility)),
    ...(s.settings.presets?.accesses ?? []).map(p => p.access.compatibility),
  ];
  for (const p of policies) {
    if (!p?.rules) continue;
    const map = new Map<string, Rule>();
    for (const rule of p.rules) {
      const k = JSON.stringify(Object.entries(rule.match).sort(([a], [b]) => a.localeCompare(b)));
      const old = map.get(k);
      if (old && old.effect !== rule.effect && !resolve)
        invalid(
          "Hay reglas contradictorias al fusionar. Confirma conservar la denegación en esos conflictos."
        );
      if (!old || rule.effect === "deny") map.set(k, rule);
    }
    p.rules = [...map.values()];
  }
}
export type CatalogAction = "merge" | "transfer" | "retire" | "delete";
export type CatalogPlan = {
  key: CatalogKey;
  source: string;
  action: CatalogAction;
  target?: string;
  confirmIdentity?: boolean;
  resolveRuleConflicts?: boolean;
};
export type CatalogPreview = {
  revision: number;
  spaceId: string;
  plan: CatalogPlan;
  counts: Record<RefClass, number>;
  affected: number;
  changed: number;
  preserved: number;
  examples: Record<RefClass, string[]>;
  warnings: string[];
  error?: string;
};
function transform(s: SpaceDocument, p: CatalogPlan, preview: CatalogPreview) {
  const src = named(s, p.key, p.source),
    dest = p.target ? named(s, p.key, p.target) : undefined;
  const refs = references(s, p.key, p.source);
  if (p.action === "retire") {
    src.retired = true;
    preview.warnings.push(
      "No se borra ni se cambia el historial. Las selecciones futuras dejarán de ser elegibles."
    );
    return;
  }
  if (p.action === "merge" || p.action === "transfer") {
    if (!dest || src.id === dest.id || dest.retired)
      invalid("Selecciona otro destino que no esté retirado.");
  }
  if (p.action === "merge") {
    if (!p.confirmIdentity)
      invalid("Confirma que ambos registros representan la misma entidad real.");
    if (p.key === "resources") {
      const a = src as Resource,
        b = dest as Resource;
      if (a.environmentIds !== undefined || b.environmentIds !== undefined)
        b.environmentIds = unique([...(b.environmentIds ?? []), ...(a.environmentIds ?? [])]);
    }
    if (p.key === "platforms") {
      const a = src as Platform,
        b = dest as Platform;
      if (a.compatibility && !b.compatibility) b.compatibility = structuredClone(a.compatibility);
      else if (a.compatibility && b.compatibility) {
        b.compatibility.rules = [
          ...(b.compatibility.rules ?? []),
          ...(a.compatibility.rules ?? []),
        ];
        if (a.compatibility.default !== b.compatibility.default)
          preview.warnings.push("Se conserva el valor por defecto de la plataforma destino.");
      }
    }
    dest!.aliases = unique([...(dest!.aliases ?? []), src.name, ...(src.aliases ?? [])]).filter(
      n => n !== dest!.name
    );
    // Re-collect after metadata/union, so copied rules and inventories remap too.
    for (const r of references(s, p.key, p.source)) r.replace(dest!.id);
    s.catalogs[p.key] = items(s, p.key).filter(x => x.id !== src.id) as never;
    normalizeRules(s, !!p.resolveRuleConflicts);
    preview.changed = refs.length;
    preview.preserved = 0;
    preview.warnings.push(
      "Destino conserva sus datos principales; se unen alias y entornos conocidos. Las etiquetas, fechas, resultados y minutos históricos permanecen intactos."
    );
  } else if (p.action === "transfer") {
    if (p.key !== "resources" && p.key !== "environments" && p.key !== "slots")
      invalid(
        "La transferencia futura se aplica a equipos, entornos y franjas. Para otros catálogos edita accesos o fusiona una identidad real."
      );
    for (const r of refs.filter(r => r.category === "future")) {
      r.replace(dest!.id);
      if (r.context) {
        const a = s.activities.find(x => x.id === r.context!.activityId)!;
        const e = contextEligibility(s, a, r.context.value);
        if (!canUse(e)) {
          r.replace(src.id);
          preview.warnings.push(r.label + ": " + e.reason);
          continue;
        }
      }
      preview.changed++;
    }
    preview.preserved = refs.length - preview.changed;
    preview.warnings.push(
      "Solo se mueven asignaciones/planes compatibles y franjas futuras. No se duplican reglas ni se cambian ejecuciones usadas."
    );
  } else if (p.action === "delete") {
    if (refs.some(r => r.category === "open"))
      invalid(
        "Hay ejecuciones en uso con este contexto. Retira la entidad o resuelve esas ejecuciones antes de borrarla."
      );
    for (const r of refs.filter(r => r.category !== "historical")) {
      r.replace();
      preview.changed++;
    }
    s.catalogs[p.key] = items(s, p.key).filter(x => x.id !== src.id) as never;
    for (const q of s.planning.queue) {
      if (
        q.assignment?.mode === "fixed" &&
        !Object.values(q.assignment.context ?? {}).some(v => typeof v === "string")
      )
        q.assignment.mode = "auto";
    }
    preview.preserved = refs.length - preview.changed;
    preview.warnings.push(
      "Se retiran referencias vivas opcionales y reglas afectadas. Los IDs y etiquetas históricos se conservan. Las asignaciones sin eje concreto vuelven a automático."
    );
  }
  validateDocument(s);
}
export function previewCatalog(w: Workspace, plan: CatalogPlan): CatalogPreview {
  const d = activeSpace(w) ?? invalid("No hay espacio activo.");
  const s = structuredClone(d);
  const refs = references(s, plan.key, plan.source);
  const counts = { structural: 0, future: 0, open: 0, historical: 0 },
    examples = {
      structural: [],
      future: [],
      open: [],
      historical: [],
    } as CatalogPreview["examples"];
  for (const r of refs) {
    counts[r.category]++;
    examples[r.category].push(r.label);
  }
  const p: CatalogPreview = {
    revision: w.revision,
    spaceId: s.space.id,
    plan: { ...plan },
    counts,
    affected: refs.length,
    changed: 0,
    preserved: refs.length,
    examples,
    warnings: [],
  };
  try {
    transform(s, plan, p);
  } catch (e) {
    p.error = e instanceof Error ? e.message : String(e);
  }
  return p;
}
export function applyCatalog(w: Workspace, p: CatalogPreview) {
  if (w.revision !== p.revision || activeSpace(w)?.space.id !== p.spaceId)
    throw new WorkspaceError(
      "conflict",
      "El espacio cambió. Recalcula el impacto antes de confirmar."
    );
  const checked = previewCatalog(w, p.plan);
  if (checked.error) invalid(checked.error);
  return editActive(w, s => transform(s, p.plan, { ...checked, warnings: [] }));
}
export const catalogImpact = (d: SpaceDocument, key: CatalogKey, i: string) =>
  references(d, key, i).reduce(n => n + 1, 0);
