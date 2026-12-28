import Ajv2020 from "ajv/dist/2020";
import schema from "../../../docs/transformation/contract/space-v6.schema.json";
import type {
  Access,
  AccessPolicy,
  Agenda,
  Bundle,
  Context,
  Duration,
  PlatformPolicy,
  Snapshot,
  SpaceDocument,
} from "./model";

export class ValidationError extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "ValidationError";
  }
}
function require(ok: unknown, code: string, description: string): asserts ok {
  if (!ok) throw new ValidationError(code, description);
}
function validDate(value: string) {
  const date = new Date(value + "T00:00:00Z");
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}
const ajv = new Ajv2020({ strict: false, allErrors: true });
ajv.addFormat("date", validDate);
ajv.addFormat(
  "date-time",
  (value: string) =>
    /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i.test(
      value
    ) &&
    validDate(value.slice(0, 10)) &&
    Number.isFinite(Date.parse(value))
);
const shape = ajv.compile<SpaceDocument | Bundle>(schema);
function bounded(start?: string, end?: string) {
  require(!start || !end || start <= end, "I07", "Las fechas no están en orden.");
}
function unique<T>(items: T[], code: string, description: string) {
  require(new Set(items).size === items.length, code, description);
}
const duration = (value?: Duration) =>
  require(!value ||
    value.minMinutes <= value.maxMinutes, "I05", "La duración mínima supera la máxima.");

function validateSpace(doc: SpaceDocument) {
  const { catalogs: cat, settings } = doc;
  const seen = new Map<string, { kind: string; owner?: string }>();
  function register(items: { id: string }[], kind: string, owner?: string) {
    for (const item of items) {
      require(!seen.has(item.id), "I01", "Identidad duplicada: " + item.id);
      seen.set(item.id, { kind, owner });
    }
  }
  function ref(id: string | null | undefined, kind: string, owner?: string, historic = false) {
    if (id == null) return;
    const found = seen.get(id);
    require(found || historic, "I02", "Referencia inexistente: " + id);
    if (found)
      require(found.kind === kind &&
        (!owner || found.owner === owner), "I03", "Referencia de tipo o actividad incorrectos: " +
        id);
  }
  const plan = settings.planning,
    appearance = settings.appearance,
    presets = settings.presets;
  register([doc.space], "space");
  register(cat.resources, "resource");
  register(cat.environments, "environment");
  register(cat.platforms, "platform");
  register(cat.accessMethods, "method");
  register(cat.slots, "slot");
  register(doc.activities, "activity");
  for (const a of doc.activities) {
    register(a.parts, "part", a.id);
    register(a.accesses, "access", a.id);
    register(a.executions, "execution", a.id);
    register(a.sessions, "session", a.id);
    register(a.goals ?? [], "goal", a.id);
    register(a.customFields ?? [], "field", a.id);
  }
  register(plan?.slotProfiles ?? [], "slotProfile");
  register(appearance?.savedThemes ?? [], "theme");
  register(settings.savedViews ?? [], "view");
  register(settings.periodGoals ?? [], "periodGoal");
  register(presets?.activities ?? [], "activityPreset");
  register(presets?.accesses ?? [], "accessPreset");
  register(presets?.agendas ?? [], "agendaPreset");
  register(doc.events, "event");
  function context(c: Context, owner: string, historic = false) {
    ref(c.resourceId, "resource", undefined, historic);
    ref(c.environmentId, "environment", undefined, historic);
    ref(c.accessId, "access", owner, historic);
  }
  function policy(p?: PlatformPolicy | AccessPolicy) {
    const rules = p?.rules ?? [];
    unique(
      rules.map(r =>
        JSON.stringify(Object.entries(r.match).sort(([a], [b]) => a.localeCompare(b)))
      ),
      "I04",
      "Reglas de compatibilidad duplicadas."
    );
    for (const r of rules) {
      ref(r.match.resourceId, "resource");
      ref(r.match.environmentId, "environment");
    }
  }
  function access(a: Pick<Access, "platformId" | "methodId" | "compatibility">) {
    ref(a.platformId, "platform");
    ref(a.methodId, "method");
    policy(a.compatibility);
  }
  function agenda(a: Agenda, historic = false) {
    unique(
      a.recurrences.map(r => r.weekday + ":" + r.slotId),
      "I06",
      "Recurrencia duplicada."
    );
    unique(
      a.exceptions.map(r => r.on + ":" + r.slotId),
      "I06",
      "Excepción duplicada."
    );
    for (const r of a.recurrences) ref(r.slotId, "slot", undefined, historic);
    for (const r of a.exceptions) {
      ref(r.slotId, "slot", undefined, historic);
      duration(r.estimate);
    }
    duration(a.estimate);
  }
  function snapshot(s: Snapshot) {
    unique(
      (s.slotNames ?? []).map(x => x.slotId),
      "I06",
      "Franja repetida en snapshot."
    );
    for (const x of s.slotNames ?? []) ref(x.slotId, "slot", undefined, true);
  }
  const { createdAt, updatedAt } = doc.space;
  require(!createdAt ||
    !updatedAt ||
    Date.parse(createdAt) <= Date.parse(updatedAt), "I07", "Fecha de espacio inválida.");
  for (const r of cat.resources) for (const i of r.environmentIds ?? []) ref(i, "environment");
  for (const p of cat.platforms) policy(p.compatibility);
  for (const s of cat.slots)
    require(s.startsAt === undefined || s.startsAt !== s.endsAt, "I05", "Franja sin duración.");
  for (const p of plan?.slotProfiles ?? []) for (const i of p.slotIds) ref(i, "slot");
  ref(plan?.preferredSlotProfileId, "slotProfile");
  ref(appearance?.activeSavedThemeId, "theme");
  unique(
    (settings.periodGoals ?? []).map(g => g.period + ":" + g.metric),
    "I08",
    "Meta del periodo duplicada."
  );
  for (const v of settings.savedViews ?? []) {
    ref(v.filters.resourceId, "resource");
    ref(v.filters.environmentId, "environment");
    ref(v.filters.platformId, "platform");
    bounded(v.filters.dateFrom, v.filters.dateTo);
  }
  for (const p of presets?.accesses ?? []) access(p.access);
  for (const p of presets?.activities ?? [])
    for (const i of p.accessPresetIds ?? []) ref(i, "accessPreset");
  for (const p of presets?.agendas ?? []) agenda(p.agenda);
  const edges = new Map<string, string[]>();
  for (const a of doc.activities) {
    edges.set(a.id, a.dependencyIds ?? []);
    for (const i of a.dependencyIds ?? []) {
      ref(i, "activity");
      require(i !== a.id, "I09", "Dependencia de sí misma.");
    }
    for (const x of a.accesses) access(x);
    for (const f of a.customFields ?? [])
      if (f.type === "select")
        require(f.options.includes(f.value), "I10", "Opción de campo inexistente.");
    for (const run of a.executions) {
      const closed = run.state === "closed";
      if (run.scope.kind === "part") ref(run.scope.partId, "part", a.id, closed);
      context(run.context, a.id, closed);
      if (run.snapshot) snapshot(run.snapshot);
      if (run.agenda) agenda(run.agenda, closed);
      bounded(run.startedOn, run.contextSince);
      bounded(run.startedOn, run.closedOn);
      bounded(run.contextSince, run.closedOn);
      let last = run.startedOn;
      for (const seg of run.previousContexts) {
        context(seg.context, a.id, true);
        snapshot(seg.snapshot);
        bounded(last, seg.startedOn);
        bounded(last, seg.endedOn);
        bounded(seg.startedOn, seg.endedOn);
        last = seg.endedOn ?? seg.startedOn ?? last;
      }
      bounded(last, run.contextSince);
      bounded(last, run.closedOn);
    }
    const runs = new Map(a.executions.map(r => [r.id, r]));
    for (const s of a.sessions) {
      ref(s.executionId, "execution", a.id);
      if (s.executionId) {
        const run = runs.get(s.executionId)!;
        require(run.state !== "planned", "I11", "Sesión real asociada a un plan sin iniciar.");
        bounded(run.startedOn, s.on);
        bounded(s.on, run.closedOn);
      }
      if (s.context) context(s.context, a.id, true);
      if (s.snapshot) snapshot(s.snapshot);
      require(s.on !== undefined ||
        s.minutes !== undefined ||
        s.notes?.trim(), "I11", "Sesión sin información.");
    }
  }
  // Iterative topological sort, no stack overflow for long dependency chains.
  const degrees = new Map([...edges].map(([k, v]) => [k, v.length]));
  const dependents = new Map<string, string[]>();
  for (const [k, values] of edges)
    for (const v of values) {
      const list = dependents.get(v) ?? [];
      list.push(k);
      dependents.set(v, list);
    }
  const ready = [...degrees].filter(([, n]) => n === 0).map(([k]) => k);
  let visited = 0;
  while (ready.length) {
    const id = ready.pop()!;
    visited++;
    for (const next of dependents.get(id) ?? []) {
      const n = degrees.get(next)! - 1;
      degrees.set(next, n);
      if (n === 0) ready.push(next);
    }
  }
  require(visited === edges.size, "I09", "Hay un ciclo de dependencias.");
  unique(
    doc.planning.queue.map(q => q.activityId),
    "I12",
    "Actividad repetida en lista."
  );
  for (const q of doc.planning.queue) {
    ref(q.activityId, "activity");
    context(q.assignment?.context ?? {}, q.activityId);
    ref(q.preferredSlotId, "slot");
  }
  for (const e of doc.events) {
    ref(e.activityId, "activity", undefined, true);
    ref(e.executionId, "execution", e.activityId, true);
  }
}

export function validateDocument(input: unknown): SpaceDocument | Bundle {
  if (!shape(input)) {
    const relevant = shape.errors
      ?.filter(e => e.keyword !== "oneOf")
      .slice(0, 4)
      .map(e => e.instancePath + " " + e.message)
      .join("; ");
    throw new ValidationError(
      "SCHEMA",
      "El documento no cumple el contrato v6. " + (relevant ?? "")
    );
  }
  const spaces = input.format === "backlog-quest-space" ? [input] : input.spaces;
  unique(
    spaces.map(s => s.space.id),
    "I13",
    "Espacio repetido en respaldo."
  );
  for (const s of spaces) validateSpace(s);
  return input;
}
