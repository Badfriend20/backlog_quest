import type {
  Activity,
  Context,
  Execution,
  Scope,
  Snapshot,
  SpaceDocument,
  AccessPolicy,
  PlatformPolicy,
} from "./model";
export type Eligibility = { kind: "allow" | "deny" | "unknown" | "notApplicable"; reason: string };
const out = (kind: Eligibility["kind"], reason: string): Eligibility => ({ kind, reason });
export const localDay = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
export const completionCount = (a: Activity) =>
  (a.historicalFacts?.untrackedCompletions ?? 0) +
  a.executions.filter(x => x.state === "closed" && x.result?.credit === "activity").length;
export const partCompletionCount = (a: Activity, pid: string) =>
  (a.parts.find(p => p.id === pid)?.historicalFacts?.untrackedCompletions ?? 0) +
  a.executions.filter(
    x =>
      x.state === "closed" &&
      x.scope.kind === "part" &&
      x.scope.partId === pid &&
      x.result?.credit !== "none"
  ).length;
/** Credits preserved from older records that lack an individual execution. */
export type HistoricalCreditSource = "activity" | "part" | "both";
export const historicalCompletionCounts = (a: Activity, scope: Scope) => ({
  activity: a.historicalFacts?.untrackedCompletions ?? 0,
  part:
    scope.kind === "part"
      ? (a.parts.find(p => p.id === scope.partId)?.historicalFacts?.untrackedCompletions ?? 0)
      : 0,
});
export const progressLabel = (x: Execution) =>
  ({
    planned: "Planificada",
    active: "En curso",
    paused: "Pausada",
    closed:
      x.result?.outcome === "abandoned"
        ? "Abandonada"
        : x.result?.outcome === "completed"
          ? "Completada"
          : "Terminada",
  })[x.state];
function policy(p: AccessPolicy | PlatformPolicy | undefined, c: Context) {
  const matches = (p?.rules ?? []).filter(r =>
    Object.entries(r.match).every(([k, v]) => Object.hasOwn(c, k) && c[k as keyof Context] === v)
  );
  if (matches.length) {
    const max = Math.max(...matches.map(r => Object.keys(r.match).length));
    return matches.some(r => Object.keys(r.match).length === max && r.effect === "deny")
      ? "deny"
      : "allow";
  }
  return p?.default ?? "inherit";
}
export function compatibility(doc: SpaceDocument, a: Activity, c: Context): Eligibility {
  const access = c.accessId == null ? undefined : a.accesses.find(x => x.id === c.accessId);
  if (c.accessId != null && !access) return out("deny", "El acceso no pertenece a esta actividad.");
  if (
    access?.retired ||
    access?.availability === "unavailable" ||
    access?.availability === "wanted"
  )
    return out("deny", "El acceso está retirado o no está disponible.");
  if (access?.availability === "unknown")
    return out("unknown", "Confirma primero la disponibilidad del acceso.");
  const platform = doc.catalogs.platforms.find(x => x.id === access?.platformId),
    method = doc.catalogs.accessMethods.find(x => x.id === access?.methodId);
  if (platform?.retired || method?.retired)
    return out("deny", "La plataforma o método está retirado.");
  if (!access && Object.keys(c).length === 0)
    return out("notApplicable", "Sin contexto registrado.");
  const resource = doc.catalogs.resources.find(x => x.id === c.resourceId);
  if (c.resourceId != null) {
    if (!resource || resource.retired) return out("deny", "El recurso físico no está disponible.");
    if (
      resource.environmentIds !== undefined &&
      c.environmentId !== undefined &&
      !(resource.environmentIds.length
        ? resource.environmentIds.includes(c.environmentId ?? "")
        : c.environmentId === null)
    )
      return out("deny", "Este entorno no está vinculado al recurso físico.");
    if (resource.environmentIds === undefined || c.environmentId === undefined)
      return out("unknown", "Define los entornos del recurso y elige uno.");
  }
  const env = doc.catalogs.environments.find(x => x.id === c.environmentId);
  if (c.environmentId != null && (!env || env.retired))
    return out("deny", "El entorno está retirado o no existe.");
  if (!access)
    return c.resourceId === undefined || c.environmentId === undefined
      ? out("unknown", "Completa el contexto o indica que no aplica.")
      : out("notApplicable", "No necesita una política de acceso.");
  if (c.resourceId === undefined || c.environmentId === undefined)
    return out("unknown", "Elige recurso y entorno o indica que no aplican.");
  if (
    c.resourceId === null &&
    c.environmentId === null &&
    !access.compatibility &&
    !platform?.compatibility
  )
    return out("notApplicable", "Este acceso no requiere equipo ni entorno.");
  const aPolicy = policy(access.compatibility, c);
  const final = aPolicy === "inherit" ? policy(platform?.compatibility, c) : aPolicy;
  return final === "allow"
    ? out("allow", "Combinación permitida por la política.")
    : final === "deny"
      ? out("deny", "La política deniega esta combinación. Elige otra o crea una excepción.")
      : out("unknown", "Falta una regla explícita de compatibilidad.");
}
export function eligibility(
  doc: SpaceDocument,
  a: Activity,
  c: Context,
  scope: Scope = { kind: "activity" },
  day = localDay()
): Eligibility {
  if (a.archived) return out("deny", "Restaura la actividad archivada.");
  if (a.availability === "blocked")
    return out("deny", "La actividad tiene una barrera de disponibilidad.");
  if (a.availability === "unknown")
    return out("unknown", "Confirma la disponibilidad de la actividad.");
  if (a.availableFrom && a.availableFrom > day)
    return out("deny", "Disponible a partir de " + a.availableFrom + ".");
  if (scope.kind === "part" && !a.parts.some(p => p.id === scope.partId && !p.retired))
    return out("deny", "La parte está retirada o no existe.");
  const pending = (a.dependencyIds ?? [])
    .map(i => doc.activities.find(x => x.id === i))
    .filter(x => !x || completionCount(x) === 0);
  if (pending.length)
    return out(
      "deny",
      "Dependencias pendientes: " +
        pending
          .map(x =>
            x?.private && doc.settings.hidePrivateByDefault !== false
              ? "Privada"
              : (x?.title ?? "Desconocida")
          )
          .join(", ") +
        "."
    );
  return contextEligibility(doc, a, c);
}
export function contextEligibility(doc: SpaceDocument, a: Activity, c: Context): Eligibility {
  if (c.accessId === undefined && a.accesses.some(x => !x.retired))
    return out("unknown", "Selecciona un acceso o confirma que no aplica.");
  return compatibility(doc, a, c);
}
export const canUse = (e: Eligibility) => e.kind === "allow" || e.kind === "notApplicable";
export function snapshotFor(d: SpaceDocument, a: Activity, scope: Scope, c: Context): Snapshot {
  const s: Snapshot = { activityTitle: a.title };
  if (scope.kind === "part") {
    const p = a.parts.find(x => x.id === scope.partId);
    if (p) s.partTitle = p.title;
  }
  const access = a.accesses.find(x => x.id === c.accessId);
  if (access?.label) s.accessLabel = access.label;
  const platform = d.catalogs.platforms.find(x => x.id === access?.platformId);
  if (platform) s.platformName = platform.name;
  const method = d.catalogs.accessMethods.find(x => x.id === access?.methodId);
  if (method) s.accessMethodName = method.name;
  const resource = d.catalogs.resources.find(x => x.id === c.resourceId);
  if (resource) s.resourceName = resource.name;
  const env = d.catalogs.environments.find(x => x.id === c.environmentId);
  if (env) s.environmentName = env.name;
  return s;
}
export const sameContext = (a: Context, b: Context) =>
  (["accessId", "resourceId", "environmentId"] as const).every(
    k => a[k] === b[k] && Object.hasOwn(a, k) === Object.hasOwn(b, k)
  );
