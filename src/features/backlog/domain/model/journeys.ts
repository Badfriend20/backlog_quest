import type {
  ActualSession,
  Agenda,
  Day,
  ContextSnapshot,
  ExecutionContext,
  Id,
  Journey,
  Outcome,
  QuestModel,
  Scope,
} from "./model";
import {
  ensureDates,
  ensureNewId,
  ensureNoAgendaConflict,
  getActivity,
  getJourney,
  isClosed,
  isScheduled,
  makeSnapshot,
  replaceActivity,
  requireRule,
  requireText,
  validateAgenda,
  validateContext,
  validateScope,
} from "./rules";

interface JourneyDraft {
  id: Id;
  activityId: Id;
  scope?: Scope;
  context?: ExecutionContext;
  agenda?: Agenda;
  notes?: string;
  checkpoint?: string;
}

function nextOrdinal(journeys: Journey[]) {
  return Math.max(0, ...journeys.map(journey => journey.ordinal)) + 1;
}

function draftJourney(model: QuestModel, input: JourneyDraft, live: boolean) {
  const activity = getActivity(model, input.activityId);
  ensureNewId(
    model.activities.flatMap(item => item.journeys),
    input.id
  );
  requireRule(!live || !activity.archived, "retired", "La actividad está archivada.");
  const scope = input.scope ?? { kind: "activity" as const };
  const context = input.context ?? {};
  validateScope(activity, scope, live);
  validateContext(model, activity, context, live);
  validateAgenda(input.agenda);
  const base = {
    id: input.id,
    ordinal: nextOrdinal(activity.journeys),
    scope: structuredClone(scope),
    context: { ...context },
    previousContexts: [],
    agenda: input.agenda ? structuredClone(input.agenda) : undefined,
    notes: input.notes,
    checkpoint: input.checkpoint,
  };
  return { activity, base };
}

function appendOpen(
  model: QuestModel,
  input: JourneyDraft,
  state: "planned" | "active",
  day?: Day
): QuestModel {
  ensureDates(day);
  const { activity, base } = draftJourney(model, input, true);
  ensureNoAgendaConflict(model, input.agenda, undefined, day);
  const journey: Journey = { ...base, state, startedOn: day };
  return replaceActivity(model, { ...activity, journeys: [...activity.journeys, journey] });
}

/** An explicit new execution. Never searches for or reuses a pending/paused journey. */
export function startJourney(model: QuestModel, input: JourneyDraft, day: Day): QuestModel {
  return appendOpen(model, input, "active", day);
}

/** Planning does not falsely claim that an execution has already started. */
export function planJourney(model: QuestModel, input: JourneyDraft): QuestModel {
  return appendOpen(model, input, "planned");
}

interface ContinueInput {
  activityId: Id;
  journeyId: Id;
  day: Day;
  context?: ExecutionContext;
  /** Required when changing access; the user confirms the same actual progress continues. */
  sameProgressConfirmed?: boolean;
}

function continueContext(model: QuestModel, input: ContinueInput, journey: Journey) {
  const activity = getActivity(model, input.activityId);
  requireRule(!activity.archived, "retired", "La actividad está archivada.");
  requireRule(!isClosed(journey), "transition", "Un recorrido cerrado no se puede continuar.");
  ensureDates(journey.startedOn, input.day);
  ensureDates(journey.previousContexts.at(-1)?.endedOn, input.day);
  validateScope(activity, journey.scope);
  const context = input.context ?? journey.context;
  validateContext(model, activity, context);
  const changedAccess = context.accessId !== journey.context.accessId;
  const changedKnownAccess = changedAccess && journey.context.accessId != null;
  const changedKnownResource =
    context.resourceId !== journey.context.resourceId && journey.context.resourceId != null;
  // A planned journey has no past execution to retain yet.
  requireRule(
    !changedKnownAccess ||
      journey.state === "planned" ||
      (journey.state === "deferred" && !journey.startedOn) ||
      input.sameProgressConfirmed,
    "continuity-required",
    "Confirma que el progreso continúa en el nuevo acceso, o inicia otro recorrido."
  );
  const previousContexts =
    (changedKnownAccess || changedKnownResource) &&
    journey.state !== "planned" &&
    !(journey.state === "deferred" && !journey.startedOn)
      ? [
          ...journey.previousContexts,
          {
            endedOn: input.day,
            context: { ...journey.context },
            snapshot: makeSnapshot(model, activity, journey.scope, journey.context),
          },
        ]
      : journey.previousContexts;
  return { context: { ...context }, previousContexts };
}

function replaceJourney(model: QuestModel, activityId: Id, journey: Journey) {
  const activity = getActivity(model, activityId);
  return replaceActivity(model, {
    ...activity,
    journeys: activity.journeys.map(item => (item.id === journey.id ? journey : item)),
  });
}

/** Cancel an unstarted intention; an actual execution must be closed instead. */
export function cancelPlannedJourney(model: QuestModel, activityId: Id, journeyId: Id): QuestModel {
  const activity = getActivity(model, activityId);
  const journey = getJourney(activity, journeyId);
  requireRule(
    journey.state === "planned",
    "transition",
    "Solo se puede cancelar una planificación sin iniciar."
  );
  return replaceActivity(model, {
    ...activity,
    journeys: activity.journeys.filter(item => item.id !== journeyId),
  });
}

/** Explicit identity, not a search by title or most recent pending journey. */
export function resumeJourney(model: QuestModel, input: ContinueInput): QuestModel {
  const activity = getActivity(model, input.activityId);
  const journey = getJourney(activity, input.journeyId);
  requireRule(
    !isClosed(journey) && journey.state !== "active",
    "transition",
    "Solo se puede continuar un recorrido planificado, pausado o aplazado."
  );
  const changes = continueContext(model, input, journey);
  ensureNoAgendaConflict(model, journey.agenda, journey.id, input.day);
  return replaceJourney(model, activity.id, {
    ...journey,
    ...changes,
    state: "active",
    startedOn: journey.startedOn ?? input.day,
  });
}

export function changeJourneyContext(model: QuestModel, input: ContinueInput): QuestModel {
  const journey = getJourney(getActivity(model, input.activityId), input.journeyId);
  requireRule(
    !isClosed(journey),
    "transition",
    "El histórico cerrado no se cambia como una ejecución activa."
  );
  const changes = continueContext(model, input, journey);
  return replaceJourney(model, input.activityId, { ...journey, ...changes });
}

/** Correct inaccurate current data without fabricating a transfer in the history. */
export function correctJourneyContext(
  model: QuestModel,
  activityId: Id,
  journeyId: Id,
  context: ExecutionContext
): QuestModel {
  const activity = getActivity(model, activityId);
  const journey = getJourney(activity, journeyId);
  requireRule(!activity.archived, "retired", "La actividad está archivada.");
  requireRule(!isClosed(journey), "transition", "El recorrido ya está cerrado.");
  validateScope(activity, journey.scope);
  validateContext(model, activity, context);
  return replaceJourney(model, activityId, { ...journey, context: { ...context } });
}

export function pauseJourney(
  model: QuestModel,
  activityId: Id,
  journeyId: Id,
  defer = false
): QuestModel {
  const journey = getJourney(getActivity(model, activityId), journeyId);
  requireRule(
    !isClosed(journey) && (journey.state === "active" || (defer && journey.state === "planned")),
    "transition",
    "Solo se puede pausar un recorrido activo o aplazar una planificación."
  );
  return replaceJourney(model, activityId, { ...journey, state: defer ? "deferred" : "paused" });
}

export function setJourneyAgenda(
  model: QuestModel,
  activityId: Id,
  journeyId: Id,
  agenda?: Agenda,
  from?: Day
): QuestModel {
  const journey = getJourney(getActivity(model, activityId), journeyId);
  requireRule(!isClosed(journey), "transition", "El histórico cerrado no reserva agenda.");
  ensureDates(from);
  validateAgenda(agenda);
  if (isScheduled(journey)) ensureNoAgendaConflict(model, agenda, journey.id, from);
  return replaceJourney(model, activityId, {
    ...journey,
    agenda: agenda ? structuredClone(agenda) : undefined,
  });
}

function completionFor(
  scope: Scope,
  outcome: Outcome,
  completesActivity?: boolean
): "activity" | "content" | "none" {
  if (outcome === "abandoned") return "none";
  return scope.kind === "activity" || completesActivity ? "activity" : "content";
}

export function finishJourney(
  model: QuestModel,
  input: {
    activityId: Id;
    journeyId: Id;
    day: Day;
    outcome: Outcome;
    completesActivity?: boolean;
    notes?: string;
  }
): QuestModel {
  const activity = getActivity(model, input.activityId);
  const journey = getJourney(activity, input.journeyId);
  requireRule(
    !isClosed(journey) && journey.state !== "planned",
    "transition",
    "El recorrido debe haber iniciado y seguir abierto."
  );
  ensureDates(journey.startedOn, input.day);
  ensureDates(journey.previousContexts.at(-1)?.endedOn, input.day);
  requireRule(
    !activity.sessions.some(
      session => session.journeyId === journey.id && session.date > input.day
    ),
    "invalid",
    "La fecha final precede a una sesión registrada."
  );
  return replaceJourney(model, activity.id, {
    ...journey,
    state: input.outcome,
    endedOn: input.day,
    completion: completionFor(journey.scope, input.outcome, input.completesActivity),
    snapshot: makeSnapshot(model, activity, journey.scope, journey.context),
    notes: input.notes ?? journey.notes,
    // Agenda remains part of the closed record but is no longer projected.
  });
}

/** History is a completed fact, not an active mission; uncertain dates are allowed. */
export function recordPastJourney(
  model: QuestModel,
  input: Omit<JourneyDraft, "agenda"> & {
    outcome: Outcome;
    startedOn?: Day;
    endedOn?: Day;
    completesActivity?: boolean;
    snapshot?: Partial<ContextSnapshot>;
  }
): QuestModel {
  ensureDates(input.startedOn, input.endedOn);
  const { activity, base } = draftJourney(model, input, false);
  const snapshot = {
    ...makeSnapshot(model, activity, base.scope, base.context),
    ...input.snapshot,
  };
  requireText(snapshot.scopeTitle, "Descripción histórica");
  const journey: Journey = {
    ...base,
    state: input.outcome,
    startedOn: input.startedOn,
    endedOn: input.endedOn,
    completion: completionFor(base.scope, input.outcome, input.completesActivity),
    snapshot,
  };
  return replaceActivity(model, { ...activity, journeys: [...activity.journeys, journey] });
}

export function recordSession(model: QuestModel, activityId: Id, input: ActualSession): QuestModel {
  const activity = getActivity(model, activityId);
  ensureNewId(activity.sessions, input.id);
  ensureDates(input.date);
  requireRule(
    Number.isSafeInteger(input.minutes) && input.minutes > 0,
    "invalid",
    "La duración debe ser positiva."
  );
  if (input.journeyId) {
    const journey = getJourney(activity, input.journeyId);
    requireRule(
      journey.state !== "planned",
      "transition",
      "No registrar tiempo real para un recorrido aún no iniciado."
    );
    ensureDates(journey.startedOn, input.date);
    if (isClosed(journey)) ensureDates(input.date, journey.endedOn);
  }
  return replaceActivity(model, { ...activity, sessions: [...activity.sessions, { ...input }] });
}
