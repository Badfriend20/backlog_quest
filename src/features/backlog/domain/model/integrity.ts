import type { Activity, Id, Journey, QuestModel, ActualSession } from "./model";
import {
  agendaConflicts,
  ensureDates,
  isClosed,
  isScheduled,
  requireRule,
  validateAgenda,
  validateContext,
  validateScope,
} from "./rules";

export interface ModelIssue {
  path: string;
  message: string;
}

/** Inspect a canonical document at a trust boundary, not a permissive legacy normalizer. */
export function inspectModel(model: QuestModel, from?: string): ModelIssue[] {
  const issues: ModelIssue[] = [];
  const report = (path: string, message: string) => issues.push({ path, message });
  function check(path: string, operation: () => void) {
    try {
      operation();
    } catch (reason) {
      report(path, reason instanceof Error ? reason.message : "Dato inválido.");
    }
  }
  function unique(path: string, ids: Id[]) {
    if (ids.some(id => !id.trim() || id.trim() !== id) || ids.length !== new Set(ids).size)
      report(path, "Identificadores vacíos o duplicados.");
  }
  const reporter = { report, check, unique };
  inspectCatalog(model, reporter);
  for (const activity of model.activities) inspectActivity(model, activity, reporter);
  inspectQueue(model, reporter);
  inspectSchedule(model, report, from);
  return issues;
}

type Reporter = {
  report: (path: string, message: string) => unknown;
  check: (path: string, operation: () => void) => void;
  unique: (path: string, ids: Id[]) => void;
};

function inspectCatalog(model: QuestModel, { report, unique }: Reporter) {
  const activityIds = model.activities.map(item => item.id);
  const resourceIds = new Set(model.resources.map(item => item.id));
  unique("activities", activityIds);
  unique("resources", [...model.resources.map(item => item.id)]);
  unique("channels", [...model.channels.map(item => item.id)]);
  unique("accessMethods", [...model.accessMethods.map(item => item.id)]);
  unique(
    "accesses",
    model.activities.flatMap(item => item.accesses.map(access => access.id))
  );
  unique(
    "journeys",
    model.activities.flatMap(item => item.journeys.map(journey => journey.id))
  );
  unique(
    "queue",
    model.queue.map(item => item.activityId)
  );
  for (const entry of [...model.channels, ...model.resources, ...model.accessMethods])
    if (!entry.name.trim()) report(entry.id, "Nombre obligatorio.");
  for (const channel of model.channels) {
    if (channel.allowedResourceIds?.some(id => !resourceIds.has(id)))
      report("channels." + channel.id, "Recurso inexistente.");
    unique("channels." + channel.id + ".allowedResourceIds", channel.allowedResourceIds ?? []);
  }
}

function inspectActivity(model: QuestModel, activity: Activity, reporter: Reporter) {
  const { report, check, unique } = reporter;
  const activityIds = model.activities.map(item => item.id);
  const path = "activities." + activity.id;
  if (!activity.title.trim()) report(path, "Nombre obligatorio.");
  if (!Number.isSafeInteger(activity.untrackedCompletions) || activity.untrackedCompletions < 0)
    report(path + ".untrackedCompletions", "Cantidad inválida.");
  check(path + ".availableFrom", () => ensureDates(activity.availableFrom));
  unique(
    path + ".contents",
    activity.contents.map(item => item.id)
  );
  unique(
    path + ".sessions",
    activity.sessions.map(item => item.id)
  );
  if (activity.dependencies.some(id => !activityIds.includes(id)))
    report(path + ".dependencies", "Dependencia inexistente.");
  if (hasDependencyCycle(model, activity.id))
    report(path + ".dependencies", "Dependencia cíclica.");
  for (const content of activity.contents)
    if (!content.title.trim()) report(path + ".contents." + content.id, "Nombre obligatorio.");

  inspectAccesses(model, activity, path, reporter);
  const ordinals = new Set<number>();
  for (const journey of activity.journeys) {
    const journeyPath = path + ".journeys." + journey.id;
    if (
      !Number.isSafeInteger(journey.ordinal) ||
      journey.ordinal < 1 ||
      ordinals.has(journey.ordinal)
    )
      report(journeyPath, "Número de recorrido inválido o duplicado.");
    ordinals.add(journey.ordinal);

    inspectJourney(model, activity, journey, journeyPath, reporter);
  }
  for (const session of activity.sessions) inspectSession(activity, session, path, check);
  if (!model.queue.some(entry => entry.activityId === activity.id))
    report(path, "Actividad sin entrada de lista.");
}

function inspectAccesses(
  model: QuestModel,
  activity: Activity,
  path: string,
  { report, unique }: Reporter
) {
  const resourceIds = new Set(model.resources.map(item => item.id));
  const channelIds = new Set(model.channels.map(item => item.id));
  const methodIds = new Set(model.accessMethods.map(item => item.id));
  for (const access of activity.accesses) {
    const accessPath = path + ".accesses." + access.id;
    if (access.channelId && !channelIds.has(access.channelId))
      report(accessPath, "Canal inexistente.");
    if (access.accessMethodId && !methodIds.has(access.accessMethodId))
      report(accessPath, "Forma de acceso inexistente.");
    if (access.allowedResourceIds?.some(id => !resourceIds.has(id)))
      report(accessPath, "Recurso inexistente.");
    unique(accessPath + ".allowedResourceIds", access.allowedResourceIds ?? []);
    if (!access.label?.trim() && !access.channelId && !access.accessMethodId)
      report(accessPath, "Acceso sin identificación.");
    const channel = model.channels.find(item => item.id === access.channelId);
    if (
      channel?.allowedResourceIds &&
      access.allowedResourceIds?.some(id => !channel.allowedResourceIds!.includes(id))
    )
      report(accessPath, "Acceso incompatible con canal.");
  }
}

function inspectJourney(
  model: QuestModel,
  activity: Activity,
  journey: Journey,
  journeyPath: string,
  reporter: Reporter
) {
  const { check } = reporter;
  const live = isScheduled(journey);
  check(journeyPath + ".scope", () => validateScope(activity, journey.scope, live));
  check(journeyPath + ".context", () => validateContext(model, activity, journey.context, live));
  check(journeyPath + ".dates", () => {
    ensureDates(journey.startedOn, journey.endedOn);
    requireRule(
      journey.state !== "active" || journey.startedOn,
      "invalid",
      "Un recorrido activo necesita fecha de inicio."
    );
    requireRule(
      journey.state !== "planned" || !journey.startedOn,
      "invalid",
      "Un recorrido planificado no está iniciado."
    );
    requireRule(
      !live || !activity.archived,
      "retired",
      "Actividad archivada con misión programada o activa."
    );
  });
  check(journeyPath + ".agenda", () => validateAgenda(journey.agenda));

  inspectOutcome(journey, journeyPath, reporter.report);
  let previous = journey.startedOn;
  for (const change of journey.previousContexts) {
    check(journeyPath + ".previousContexts", () => {
      ensureDates(previous, change.endedOn);
      ensureDates(change.endedOn, journey.endedOn);
      validateContext(model, activity, change.context, false);
    });
    previous = change.endedOn;
  }
}

function inspectOutcome(journey: Journey, journeyPath: string, report: Reporter["report"]) {
  if (journey.scope.kind === "historical-content" && !isClosed(journey))
    report(journeyPath, "Contenido histórico fuera de un recorrido cerrado.");
  if (isClosed(journey)) {
    if (!journey.snapshot.scopeTitle.trim()) report(journeyPath, "Falta la descripción histórica.");
    if ((journey.state === "abandoned") !== (journey.completion === "none"))
      report(journeyPath, "Resultado de cierre incoherente.");
    if (
      journey.state !== "abandoned" &&
      journey.scope.kind === "activity" &&
      journey.completion !== "activity"
    )
      report(journeyPath, "Terminación de actividad incoherente.");
  }
}

function inspectSession(
  activity: Activity,
  session: ActualSession,
  path: string,
  check: Reporter["check"]
) {
  check(path + ".sessions." + session.id, () => {
    ensureDates(session.date);
    requireRule(
      Number.isSafeInteger(session.minutes) && session.minutes > 0,
      "invalid",
      "Duración inválida."
    );
    if (session.journeyId) {
      const owner = activity.journeys.find(item => item.id === session.journeyId);
      requireRule(owner && owner.state !== "planned", "invalid", "Recorrido de sesión inválido.");
      ensureDates(owner.startedOn, session.date);
      ensureDates(session.date, owner.endedOn);
    }
  });
}

function inspectQueue(model: QuestModel, { report, check }: Reporter) {
  for (const entry of model.queue) {
    const activity = model.activities.find(item => item.id === entry.activityId);
    if (!activity) report("queue." + entry.activityId, "Actividad inexistente.");
    else if (entry.preferredContext)
      // A list assignment is an intention, not a live execution. Inactive devices can
      // remain assigned but will not be recommended until they are usable.
      check("queue." + entry.activityId, () =>
        validateContext(model, activity, entry.preferredContext!, false)
      );
    if (entry.deviceFixed && !entry.preferredContext?.resourceId)
      report("queue." + entry.activityId, "Un dispositivo asignado necesita una referencia.");
    check("queue." + entry.activityId + ".deferredOn", () => ensureDates(entry.deferredOn));
  }
}

function inspectSchedule(model: QuestModel, report: Reporter["report"], from?: string) {
  const scheduled = model.activities.flatMap(activity => activity.journeys.filter(isScheduled));
  for (const [index, journey] of scheduled.entries()) {
    if (
      scheduled.slice(index + 1).some(other => agendaConflicts(journey.agenda, other.agenda, from))
    )
      report("journeys." + journey.id + ".agenda", "Conflicto de agenda.");
  }
}

function hasDependencyCycle(model: QuestModel, id: Id): boolean {
  const visited = new Set<Id>();
  function reachesStart(current: Id): boolean {
    if (current === id) return true;
    if (visited.has(current)) return false;
    visited.add(current);
    return (model.activities.find(item => item.id === current)?.dependencies ?? []).some(
      reachesStart
    );
  }
  return (model.activities.find(item => item.id === id)?.dependencies ?? []).some(reachesStart);
}
