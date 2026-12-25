import type {
  Access,
  Activity,
  Agenda,
  ContextSnapshot,
  ExecutionContext,
  Id,
  Journey,
  QuestModel,
  Scope,
} from "./model";

export type DomainErrorCode =
  | "invalid"
  | "duplicate"
  | "not-found"
  | "retired"
  | "incompatible"
  | "conflict"
  | "transition"
  | "continuity-required"
  | "in-use";

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    message: string
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export function requireRule(
  condition: unknown,
  code: DomainErrorCode,
  message: string
): asserts condition {
  if (!condition) throw new DomainError(code, message);
}

export function requireText(value: string, field: string): string {
  const result = value.trim();
  requireRule(result, "invalid", `${field} es obligatorio.`);
  return result;
}

export function ensureNewId(items: ReadonlyArray<{ id: Id }>, id: Id) {
  requireRule(id.trim() === id && id.length, "invalid", "Identificador inválido.");
  requireRule(!items.some(item => item.id === id), "duplicate", "Identificador duplicado.");
}

export function dateIsValid(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + "T00:00:00Z");
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === day;
}

export function ensureDates(start?: string, end?: string) {
  requireRule(start === undefined || dateIsValid(start), "invalid", "Fecha de inicio inválida.");
  requireRule(end === undefined || dateIsValid(end), "invalid", "Fecha final inválida.");
  requireRule(!start || !end || start <= end, "invalid", "La fecha final precede al inicio.");
}

export function getActivity(model: QuestModel, id: Id): Activity {
  const activity = model.activities.find(item => item.id === id);
  requireRule(activity, "not-found", "Actividad no encontrada.");
  return activity;
}

export function replaceActivity(model: QuestModel, activity: Activity): QuestModel {
  return {
    ...model,
    activities: model.activities.map(item => (item.id === activity.id ? activity : item)),
  };
}

export function getJourney(activity: Activity, id: Id): Journey {
  const journey = activity.journeys.find(item => item.id === id);
  requireRule(journey, "not-found", "Recorrido no encontrado en esta actividad.");
  return journey;
}

export function isClosed(
  journey: Journey
): journey is Extract<Journey, { snapshot: ContextSnapshot }> {
  return ["finished", "completed", "abandoned"].includes(journey.state);
}

export function isScheduled(journey: Journey): boolean {
  return journey.state === "active" || journey.state === "planned";
}

export function validateScope(activity: Activity, scope: Scope, live = true) {
  if (scope.kind === "activity") return;
  if (scope.kind === "historical-content") {
    requireRule(!live, "invalid", "Un contenido histórico no puede iniciar una ejecución.");
    requireText(scope.title, "Contenido histórico");
    return;
  }
  const content = activity.contents.find(item => item.id === scope.contentId);
  requireRule(content, "not-found", "El contenido no pertenece a esta actividad.");
  requireRule(!live || !content.retired, "retired", "El contenido está retirado.");
}

export function allowedResources(model: QuestModel, access?: Access): Id[] {
  const channel = model.channels.find(item => item.id === access?.channelId);
  return model.resources
    .filter(
      resource =>
        !resource.retired &&
        (!channel?.allowedResourceIds || channel.allowedResourceIds.includes(resource.id)) &&
        (!access?.allowedResourceIds || access.allowedResourceIds.includes(resource.id))
    )
    .map(resource => resource.id);
}

export function validateContext(
  model: QuestModel,
  activity: Activity,
  context: ExecutionContext,
  live = true
) {
  for (const id of [context.accessId, context.resourceId]) {
    requireRule(
      id == null || (id.trim() === id && id.length > 0),
      "invalid",
      "Identificador de contexto inválido."
    );
  }
  const access = context.accessId
    ? activity.accesses.find(item => item.id === context.accessId)
    : undefined;
  requireRule(!context.accessId || access, "not-found", "El acceso no pertenece a esta actividad.");
  if (access && live) {
    requireRule(!access.retired, "retired", "El acceso está retirado.");
    const channel = model.channels.find(item => item.id === access.channelId);
    const method = model.accessMethods.find(item => item.id === access.accessMethodId);
    requireRule(
      !access.channelId || (channel && !channel.retired),
      "retired",
      "Canal no disponible."
    );
    requireRule(
      !access.accessMethodId || (method && !method.retired),
      "retired",
      "Forma de acceso no disponible."
    );
  }
  if (context.resourceId) {
    requireRule(
      model.resources.some(item => item.id === context.resourceId),
      "not-found",
      "Recurso no encontrado."
    );
    requireRule(
      !live || allowedResources(model, access).includes(context.resourceId),
      "incompatible",
      "El recurso no está habilitado para este acceso."
    );
  }
}

export function makeSnapshot(
  model: QuestModel,
  activity: Activity,
  scope: Scope,
  context: ExecutionContext
): ContextSnapshot {
  const access = activity.accesses.find(item => item.id === context.accessId);
  const channel = model.channels.find(item => item.id === access?.channelId);
  const method = model.accessMethods.find(item => item.id === access?.accessMethodId);
  let scopeTitle = activity.title;
  if (scope.kind === "historical-content") scopeTitle = scope.title;
  if (scope.kind === "content")
    scopeTitle = activity.contents.find(item => item.id === scope.contentId)!.title;
  return {
    scopeTitle,
    accessLabel: access?.label,
    channelName: channel?.name,
    accessMethodName: method?.name,
    resourceName: model.resources.find(item => item.id === context.resourceId)?.name,
  };
}

const VALID_SLOTS = new Set(["first", "second", "secondary", "flexible"]);

export function validateAgenda(agenda?: Agenda) {
  if (!agenda) return;
  requireRule(
    agenda.slots.length || agenda.exceptions.some(item => item.action === "add"),
    "invalid",
    "Una agenda requiere alguna sesión."
  );
  const duration = (min: number, max: number) =>
    Number.isInteger(min) && Number.isInteger(max) && min >= 10 && max <= 600 && min <= max;
  requireRule(
    duration(agenda.durationMin, agenda.durationMax),
    "invalid",
    "Duración de agenda inválida."
  );
  const slots = new Set<string>();
  for (const slot of agenda.slots) {
    const key = `${slot.weekday}:${slot.slotId}`;
    requireRule(
      Number.isInteger(slot.weekday) &&
        slot.weekday >= 0 &&
        slot.weekday <= 6 &&
        VALID_SLOTS.has(slot.slotId),
      "invalid",
      "Sesión programada inválida."
    );
    requireRule(!slots.has(key), "duplicate", "Sesión programada duplicada.");
    slots.add(key);
  }
  const exceptionIds = new Set<Id>();
  const exceptionSlots = new Set<string>();
  for (const entry of agenda.exceptions) {
    // A skip and an add may replace a recurring session on the same date and slot.
    const key = `${entry.date}:${entry.slotId}:${entry.action}`;
    requireRule(
      dateIsValid(entry.date) && VALID_SLOTS.has(entry.slotId) && entry.id.trim(),
      "invalid",
      "Excepción inválida."
    );
    requireRule(
      !exceptionIds.has(entry.id) && !exceptionSlots.has(key),
      "duplicate",
      "Excepción duplicada."
    );
    requireRule(
      duration(entry.durationMin ?? agenda.durationMin, entry.durationMax ?? agenda.durationMax),
      "invalid",
      "Duración de excepción inválida."
    );
    exceptionIds.add(entry.id);
    exceptionSlots.add(key);
  }
}

function occursOn(agenda: Agenda, date: string, slotId: string) {
  const overrides = agenda.exceptions.filter(item => item.date === date && item.slotId === slotId);
  if (overrides.some(item => item.action === "add")) return true;
  if (overrides.some(item => item.action === "skip")) return false;
  return agenda.slots.some(
    slot => slot.weekday === new Date(date + "T12:00:00Z").getUTCDay() && slot.slotId === slotId
  );
}

export function agendaConflicts(first?: Agenda, second?: Agenda, from?: string): boolean {
  if (!first || !second) return false;
  if (
    first.slots.some(slot =>
      second.slots.some(other => slot.weekday === other.weekday && slot.slotId === other.slotId)
    )
  )
    return true;
  return (
    first.exceptions.some(
      entry =>
        entry.action === "add" &&
        (!from || entry.date >= from) &&
        occursOn(second, entry.date, entry.slotId)
    ) ||
    second.exceptions.some(
      entry =>
        entry.action === "add" &&
        (!from || entry.date >= from) &&
        occursOn(first, entry.date, entry.slotId)
    )
  );
}

export function ensureNoAgendaConflict(
  model: QuestModel,
  agenda?: Agenda,
  ignoredId?: Id,
  from?: string
) {
  requireRule(
    !model.activities.some(activity =>
      activity.journeys.some(
        journey =>
          journey.id !== ignoredId &&
          isScheduled(journey) &&
          agendaConflicts(agenda, journey.agenda, from)
      )
    ),
    "conflict",
    "La agenda coincide con otro recorrido programado o activo."
  );
}
