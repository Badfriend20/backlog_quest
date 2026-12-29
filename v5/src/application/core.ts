import type {
  Access,
  Activity,
  Catalogs,
  Context,
  Execution,
  Field,
  Goal,
  Part,
  Priority,
  Progress,
  Result,
  Scope,
  Session,
  Settings,
  Snapshot,
  SpaceDocument,
  SavedView,
  AccessPreset,
  ActivityPreset,
} from "../domain/model";
import {
  canUse,
  eligibility,
  historicalCompletionCounts,
  localDay,
  sameContext,
  snapshotFor,
} from "../domain/compatibility";
import type { HistoricalCreditSource } from "../domain/compatibility";
import { assertAgendaAvailable } from "../domain/agenda";
import { activeSpace } from "./workspace";
import type { Workspace } from "./workspace";
import { id, invalid, modify } from "./commands";
export const editActive = (w: Workspace, fn: (s: SpaceDocument) => void) =>
  modify(w, (activeSpace(w) ?? invalid("Primero crea un espacio.")).space.id, fn);
export const activityOf = (s: SpaceDocument, aid: string) =>
  s.activities.find(a => a.id === aid) ?? invalid("La actividad ya no existe.");
const runOf = (a: Activity, rid: string) =>
  a.executions.find(x => x.id === rid) ?? invalid("La ejecución ya no existe.");
const required = (v: string) => v.trim() || invalid("Escribe un nombre.");
const trimOptional = (v: string | undefined) => v?.trim() || undefined;
export function auditActivity(
  s: SpaceDocument,
  activityId: string,
  kind: string,
  description: string,
  executionId?: string
) {
  s.events.push({
    id: id(),
    kind,
    at: new Date().toISOString(),
    description,
    activityId,
    ...(executionId ? { executionId } : {}),
  });
}
export function activityCopySummary(activities: Activity[]) {
  return (
    activities.length +
    " actividades · " +
    activities.reduce((n, a) => n + a.parts.length, 0) +
    " partes · " +
    activities.reduce((n, a) => n + a.accesses.length, 0) +
    " accesos. Se copian metadatos, dependencias y checklist reiniciado; no se copian ejecuciones, sesiones, progreso, créditos ni Lista."
  );
}
export type ActivityMetadata = Pick<
  Activity,
  | "title"
  | "kind"
  | "cover"
  | "notes"
  | "priority"
  | "availability"
  | "availableFrom"
  | "repeatPreference"
  | "private"
  | "favorite"
  | "tags"
  | "dependencyIds"
  | "progress"
>;
export const editActivity = (w: Workspace, aid: string, patch: Partial<ActivityMetadata>) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    Object.assign(a, patch);
    a.title = required(a.title);
    a.kind = trimOptional(a.kind);
    a.cover = trimOptional(a.cover);
    a.tags = a.tags ? [...new Set(a.tags.map(x => x.trim()).filter(Boolean))] : undefined;
    // Undefined keys are not JSON. Remove only changed optional keys.
    for (const k of Object.keys(a) as (keyof Activity)[]) if (a[k] === undefined) delete a[k];
  });
export const archiveActivities = (w: Workspace, ids: string[], archived: boolean) =>
  editActive(w, s => {
    for (const aid of new Set(ids)) activityOf(s, aid).archived = archived;
  });
export const bulkPriority = (w: Workspace, ids: string[], priority: Priority) =>
  editActive(w, s => {
    for (const aid of new Set(ids)) activityOf(s, aid).priority = priority;
  });
export const duplicateActivities = (w: Workspace, ids: string[]) =>
  editActive(w, s => {
    for (const aid of new Set(ids)) {
      const source = activityOf(s, aid);
      const n = structuredClone(source);
      n.id = id();
      n.title = source.title + " (copia)";
      n.archived = false;
      n.parts = n.parts.map(p => {
        const x = { ...p, id: id() };
        delete x.historicalFacts;
        return x;
      });
      n.accesses = n.accesses.map(x => ({ ...x, id: id() }));
      n.executions = [];
      n.sessions = [];
      delete n.historicalFacts;
      delete n.progress;
      n.goals = n.goals?.map(g => ({ ...g, id: id(), done: false }));
      n.customFields = n.customFields?.map(f => ({ ...f, id: id() }));
      if (!n.goals) delete n.goals;
      if (!n.customFields) delete n.customFields;
      s.activities.push(n);
    }
  });
export const deleteActivity = (w: Workspace, aid: string, confirmed: boolean) =>
  editActive(w, s => {
    if (!confirmed) invalid("Confirma la eliminación de esta actividad y su historial.");
    const removed = activityOf(s, aid);
    s.activities = s.activities.filter(a => a.id !== aid);
    for (const a of s.activities)
      if (a.dependencyIds) a.dependencyIds = a.dependencyIds.filter(i => i !== aid);
    s.planning.queue = s.planning.queue.filter(q => q.activityId !== aid);
    // Explicit permanent deletion includes the target's log to avoid leaking
    // a deleted private activity through orphan descriptions.
    s.events = s.events.filter(
      e => e.activityId !== aid && !removed.executions.some(r => r.id === e.executionId)
    );
  });
export const savePart = (w: Workspace, aid: string, p: Part) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    const value = { ...p, title: required(p.title) };
    const idx = a.parts.findIndex(x => x.id === p.id);
    if (idx < 0) a.parts.push(value);
    else a.parts[idx] = value;
  });
export const movePart = (w: Workspace, aid: string, pid: string, direction: -1 | 1) =>
  editActive(w, s => {
    const parts = activityOf(s, aid).parts;
    const index = parts.findIndex(p => p.id === pid);
    const destination = index + direction;
    if (index < 0 || destination < 0 || destination >= parts.length)
      invalid("No hay otra posición disponible.");
    [parts[index], parts[destination]] = [parts[destination], parts[index]];
  });
export const deletePart = (w: Workspace, aid: string, pid: string) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    if (a.parts.find(p => p.id === pid)?.historicalFacts)
      invalid("La parte conserva hechos históricos agregados. Retírala para conservarlos.");
    if (
      a.executions.some(
        x => x.state !== "closed" && x.scope.kind === "part" && x.scope.partId === pid
      )
    )
      invalid(
        "La parte tiene ejecuciones abiertas. Retírala o resuelve esas ejecuciones antes de eliminarla."
      );
    a.parts = a.parts.filter(p => p.id !== pid);
  });
export const saveAccess = (
  w: Workspace,
  aid: string,
  access: Access,
  additions: Partial<Catalogs> = {}
) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    for (const k of Object.keys(additions) as (keyof Catalogs)[])
      (s.catalogs[k] as { id: string }[]).push(...(additions[k] ?? []));
    const i = a.accesses.findIndex(x => x.id === access.id);
    if (i < 0) a.accesses.push(access);
    else a.accesses[i] = access;
  });
export const deleteAccess = (w: Workspace, aid: string, accessId: string) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    if (
      a.executions.some(x =>
        x.state === "active" || x.state === "paused" ? x.context.accessId === accessId : false
      )
    )
      invalid(
        "El acceso está asociado a una ejecución en uso. Corrige o cambia su contexto primero; también puedes retirarlo."
      );
    for (const x of a.executions)
      if (x.state === "planned" && x.context.accessId === accessId) delete x.context.accessId;
    for (const q of s.planning.queue.filter(q => q.activityId === aid))
      if (q.assignment?.context?.accessId === accessId) {
        delete q.assignment.context.accessId;
        if (!Object.values(q.assignment.context).some(v => typeof v === "string"))
          q.assignment.mode = "auto";
      }
    a.accesses = a.accesses.filter(x => x.id !== accessId);
  });
export type ContextAdditions = { catalogs: Partial<Catalogs>; accesses: Access[] };
export const emptyContextAdditions = (): ContextAdditions => ({ catalogs: {}, accesses: [] });
export function previewContextAdditions(
  s: SpaceDocument,
  a: Activity,
  additions: ContextAdditions
) {
  const catalogs = { ...s.catalogs };
  for (const k of Object.keys(additions.catalogs) as (keyof Catalogs)[])
    (catalogs[k] as { id: string }[]) = [...s.catalogs[k], ...(additions.catalogs[k] ?? [])];
  return {
    space: { ...s, catalogs },
    activity: { ...a, accesses: [...a.accesses, ...additions.accesses] },
  };
}
function appendContextAdditions(s: SpaceDocument, a: Activity, additions: ContextAdditions) {
  const preview = previewContextAdditions(s, a, additions);
  s.catalogs = preview.space.catalogs;
  a.accesses = preview.activity.accesses;
}
export type NewRun = {
  scope: Scope;
  context: Context;
  label?: string;
  notes?: string;
  progress?: Progress;
  startedOn?: string;
};
function assertStart(s: SpaceDocument, a: Activity, r: Pick<Execution, "scope" | "context">) {
  const e = eligibility(s, a, r.context, r.scope);
  if (!canUse(e)) invalid(e.reason);
}
const snap = (
  s: SpaceDocument,
  a: Activity,
  x: Pick<Execution, "scope" | "context" | "agenda">
): Snapshot => {
  const value = snapshotFor(s, a, x.scope, x.context);
  if (x.agenda) {
    const slots = new Set([...x.agenda.recurrences, ...x.agenda.exceptions].map(r => r.slotId));
    value.slotNames = s.catalogs.slots
      .filter(r => slots.has(r.id))
      .map(r => ({ slotId: r.id, label: r.name }));
  }
  return value;
};
export type PastRun = {
  result: Result;
  closedOn?: string;
  historicalCredit?: HistoricalCreditSource;
};
function consumeHistoricalCredit(a: Activity, scope: Scope, past: PastRun) {
  const source = past.historicalCredit;
  if (!source) return;
  if (scope.kind === "part" && !a.parts.some(p => p.id === scope.partId))
    invalid("La parte ya no existe.");
  const counts = historicalCompletionCounts(a, scope);
  const activity = source === "activity" || source === "both";
  const part = source === "part" || source === "both";
  if (
    past.result.outcome === "abandoned" ||
    past.result.credit !== (activity ? "activity" : "part")
  )
    invalid("El crédito de la ejecución debe corresponder a la terminación anterior seleccionada.");
  if ((activity && counts.activity < 1) || (part && counts.part < 1))
    invalid("La terminación anterior seleccionada ya no está disponible.");
  const consume = (item: Activity | Part) => {
    const facts = item.historicalFacts!;
    const remaining = (facts.untrackedCompletions ?? 0) - 1;
    if (remaining > 0) facts.untrackedCompletions = remaining;
    else delete facts.untrackedCompletions;
    if (!Object.keys(facts).length) delete item.historicalFacts;
  };
  if (activity) consume(a);
  if (part && scope.kind === "part") consume(a.parts.find(p => p.id === scope.partId)!);
}
export const createRun = (
  w: Workspace,
  aid: string,
  draft: NewRun,
  mode: "planned" | "active" | "closed",
  past?: PastRun,
  additions = emptyContextAdditions()
) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    if (past?.historicalCredit && mode !== "closed")
      invalid("Solo una ejecución anterior puede usar una terminación ya registrada.");
    appendContextAdditions(s, a, additions);
    const { startedOn, ...fields } = draft;
    const x: Execution = { ...fields, id: id(), state: mode, previousContexts: [] };
    if (mode === "active") {
      assertStart(s, a, x);
      x.startedOn = startedOn ?? localDay();
      x.contextSince = x.startedOn;
      x.snapshot = snap(s, a, x);
    }
    if (mode === "closed") {
      if (!past) invalid("Elige resultado del registro pasado.");
      consumeHistoricalCredit(a, draft.scope, past!);
      if (startedOn) x.startedOn = startedOn;
      if (past!.closedOn) x.closedOn = past!.closedOn;
      x.result = past!.result;
      x.snapshot = snap(s, a, x);
    }
    a.executions.push(x);
    auditActivity(
      s,
      aid,
      "execution-created",
      mode === "active"
        ? "Se inició una ejecución."
        : mode === "planned"
          ? "Se preparó una ejecución."
          : past?.historicalCredit
            ? "Se registró una ejecución anterior con crédito histórico existente."
            : "Se registró un hecho pasado.",
      x.id
    );
  });
export const pauseRun = (w: Workspace, aid: string, rid: string) =>
  editActive(w, s => {
    const x = runOf(activityOf(s, aid), rid);
    if (x.state !== "active") invalid("Solo se puede pausar una ejecución en curso.");
    x.state = "paused";
    auditActivity(s, aid, "execution-paused", "Se pausó una ejecución.", rid);
  });
export const resumeRun = (w: Workspace, aid: string, rid: string) =>
  editActive(w, s => {
    const a = activityOf(s, aid),
      x = runOf(a, rid);
    if (x.state !== "paused" && x.state !== "planned")
      invalid("Solo se puede continuar una ejecución pausada o planificada.");
    assertStart(s, a, x);
    assertAgendaAvailable(s, x);
    if (x.state === "planned") {
      x.startedOn = localDay();
      x.contextSince = x.startedOn;
      x.snapshot = snap(s, a, x);
    }
    x.state = "active";
    auditActivity(s, aid, "execution-resumed", "Se continuó una ejecución.", rid);
  });
export const changeRunContext = (
  w: Workspace,
  aid: string,
  rid: string,
  context: Context,
  mode: "change" | "correct",
  continuity: boolean,
  day?: string,
  additions = emptyContextAdditions()
) =>
  editActive(w, s => {
    const a = activityOf(s, aid),
      x = runOf(a, rid);
    appendContextAdditions(s, a, additions);
    if (sameContext(x.context, context)) return;
    if (x.state === "closed" && mode !== "correct")
      invalid("Un hecho cerrado solo puede corregirse.");
    if (x.state === "planned") {
      x.context = context;
      auditActivity(s, aid, "plan-context", "Se cambió el contexto previsto.", rid);
      return;
    }
    if (mode === "change") {
      if (!continuity) invalid("Confirma que es la misma ejecución y que el progreso continúa.");
      assertStart(s, a, { scope: x.scope, context });
      const seg = {
        context: x.context,
        snapshot: x.snapshot!,
        ...(x.contextSince ? { startedOn: x.contextSince } : {}),
        ...(day ? { endedOn: day } : {}),
      };
      x.previousContexts.push(seg);
      if (day) x.contextSince = day;
      else delete x.contextSince;
    }
    const oldContext = x.context;
    x.context = context;
    // Corrections are factual, with no fabricated new segment/time.
    const updated = snap(s, a, x);
    if (mode === "correct" && x.snapshot) {
      // Preserve unrelated frozen labels; only the selected axes are rectified.
      const old = x.snapshot;
      const next = { ...old };
      for (const k of [
        "accessLabel",
        "platformName",
        "accessMethodName",
        "resourceName",
        "environmentName",
      ] as const) {
        const axis =
          k === "resourceName"
            ? "resourceId"
            : k === "environmentName"
              ? "environmentId"
              : "accessId";
        if (oldContext[axis] === context[axis]) continue;
        if (updated[k] !== undefined) next[k] = updated[k];
        else delete next[k];
      }
      x.snapshot = next;
    } else x.snapshot = updated;
    auditActivity(
      s,
      aid,
      mode === "correct" ? "context-corrected" : "context-changed",
      mode === "correct" ? "Se corrigió el contexto." : "Se cambió el contexto de la ejecución.",
      rid
    );
  });
// Correct identification of the same execution, not a new use or continuation.
export const correctRunDetails = (
  w: Workspace,
  aid: string,
  rid: string,
  draft: { label?: string; startedOn?: string; scope: Scope; result?: Result; confirmed: boolean }
) =>
  editActive(w, s => {
    const a = activityOf(s, aid),
      x = runOf(a, rid);
    const part =
      draft.scope.kind === "part"
        ? a.parts.find(p => draft.scope.kind === "part" && p.id === draft.scope.partId)
        : undefined;
    if (draft.scope.kind === "part" && !part) invalid("La parte ya no existe.");
    const changed = JSON.stringify(x.scope) !== JSON.stringify(draft.scope);
    if (changed && x.state !== "planned" && !draft.confirmed)
      invalid("Confirma la corrección del ámbito histórico.");
    if (part?.retired && x.state !== "closed" && changed) invalid("Selecciona una parte vigente.");
    if (changed) {
      x.scope = draft.scope;
      if (x.state === "closed") {
        if (!draft.result) invalid("Confirma el crédito corregido.");
        x.result = draft.result;
      }
      // Only the scope label was incorrect. All context labels and dates survive.
      for (const snapshot of [x.snapshot, ...x.previousContexts.map(c => c.snapshot)]) {
        if (!snapshot) continue;
        if (part) snapshot.partTitle = part.title;
        else delete snapshot.partTitle;
      }
    }
    if (draft.label?.trim()) x.label = draft.label.trim();
    else delete x.label;
    if (x.state !== "planned" && draft.startedOn !== x.startedOn) {
      const old = x.startedOn;
      const first = x.previousContexts[0];
      if (first && old && first.startedOn === old) {
        if (draft.startedOn) first.startedOn = draft.startedOn;
        else delete first.startedOn;
      } else if (!first && old && x.contextSince === old) {
        if (draft.startedOn) x.contextSince = draft.startedOn;
        else delete x.contextSince;
      }
      if (draft.startedOn) x.startedOn = draft.startedOn;
      else delete x.startedOn;
    }
    auditActivity(s, aid, "execution-corrected", "Se corrigieron los datos de una ejecución.", rid);
  });
export const updateRunProgress = (
  w: Workspace,
  aid: string,
  rid: string,
  progress: Progress | undefined,
  notes: string
) =>
  editActive(w, s => {
    const x = runOf(activityOf(s, aid), rid);
    if (progress) x.progress = progress;
    else delete x.progress;
    x.notes = notes;
    auditActivity(s, aid, "progress-edited", "Se editaron progreso y notas.", rid);
  });
export const closeRun = (
  w: Workspace,
  aid: string,
  rid: string,
  result: Result,
  closedOn?: string,
  disposition: "keep" | "repeat" | "later" | "remove" = "keep",
  confirmedPins = false
) =>
  editActive(w, s => {
    const a = activityOf(s, aid),
      x = runOf(a, rid);
    const initialClose = x.state !== "closed";
    if (x.state === "planned") invalid("Inicia el plan o registra un hecho pasado por separado.");
    x.state = "closed";
    x.result = result;
    if (closedOn) x.closedOn = closedOn;
    else delete x.closedOn;
    auditActivity(
      s,
      aid,
      "execution-result",
      initialClose ? "Se cerró una ejecución." : "Se corrigió un resultado.",
      rid
    );
    if (initialClose && result.credit === "activity" && disposition !== "keep") {
      const q = s.planning.queue.find(q => q.activityId === aid);
      if (q && disposition === "remove") {
        const i = s.planning.queue.indexOf(q);
        if (s.planning.queue.slice(i).some(q => q.pinned) && !confirmedPins)
          invalid("Confirma la compactación de puestos fijos.");
        s.planning.queue.splice(i, 1);
      } else if (disposition === "repeat" || disposition === "later") {
        if (q) {
          q.intent = disposition;
          delete q.deferredUntil;
        } else s.planning.queue.push({ activityId: aid, intent: disposition });
      }
    }
  });
export const removePlan = (w: Workspace, aid: string, rid: string) =>
  editActive(w, s => {
    const a = activityOf(s, aid),
      x = runOf(a, rid);
    if (x.state !== "planned") invalid("Un hecho de uso no se elimina como un plan.");
    a.executions = a.executions.filter(r => r.id !== rid);
    for (const session of a.sessions) if (session.executionId === rid) delete session.executionId;
    s.events = s.events.filter(e => e.executionId !== rid);
    auditActivity(s, aid, "plan-removed", "Se quitó un plan sin registrar uso.");
  });
export const removeExecution = (w: Workspace, aid: string, rid: string, confirmed: boolean) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    const run = runOf(a, rid);
    if (run.state !== "closed" || !confirmed)
      invalid("Solo se elimina un hecho cerrado con confirmación explícita.");
    a.executions = a.executions.filter(r => r.id !== rid);
    for (const session of a.sessions) if (session.executionId === rid) delete session.executionId;
    s.events = s.events.filter(e => e.executionId !== rid);
    auditActivity(
      s,
      aid,
      "execution-removed",
      "Se eliminó una ejecución; se conservaron sus sesiones independientes."
    );
  });
export const saveSession = (w: Workspace, aid: string, session: Session) =>
  editActive(w, s => {
    const a = activityOf(s, aid),
      x = structuredClone(session);
    const i = a.sessions.findIndex(t => t.id === x.id),
      old = a.sessions[i];
    if (x.context) {
      const fresh = snapshotFor(s, a, { kind: "activity" }, x.context);
      if (old?.snapshot && old.context) {
        x.snapshot = { ...old.snapshot };
        for (const k of [
          "accessLabel",
          "platformName",
          "accessMethodName",
          "resourceName",
          "environmentName",
        ] as const) {
          const axis =
            k === "resourceName"
              ? "resourceId"
              : k === "environmentName"
                ? "environmentId"
                : "accessId";
          if (old.context[axis] === x.context[axis]) continue;
          if (fresh[k] !== undefined) x.snapshot[k] = fresh[k];
          else delete x.snapshot[k];
        }
      } else x.snapshot = fresh;
    } else delete x.snapshot;
    if (i < 0) a.sessions.push(x);
    else a.sessions[i] = x;
    auditActivity(s, aid, "session-saved", "Se guardó una sesión real.", x.executionId);
  });
export const removeSession = (w: Workspace, aid: string, sid: string) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    a.sessions = a.sessions.filter(x => x.id !== sid);
  });
export const saveGoal = (w: Workspace, aid: string, goal: Goal | null, gid: string) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    const list = a.goals ?? (a.goals = []);
    const index = list.findIndex(x => x.id === gid);
    if (!goal) {
      if (index >= 0) list.splice(index, 1);
    } else if (index >= 0) list[index] = { ...goal, title: required(goal.title) };
    else list.push({ ...goal, title: required(goal.title) });
  });
export const saveCustomField = (w: Workspace, aid: string, field: Field | null, fid: string) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    const list = a.customFields ?? (a.customFields = []);
    const index = list.findIndex(x => x.id === fid);
    if (!field) {
      if (index >= 0) list.splice(index, 1);
    } else if (index >= 0) list[index] = field;
    else list.push(field);
  });
export const saveLibraryView = (w: Workspace, view: SavedView) =>
  editActive(w, s => {
    s.settings.savedViews = [...(s.settings.savedViews ?? []).filter(v => v.id !== view.id), view];
  });
export const deleteLibraryView = (w: Workspace, vid: string) =>
  editActive(w, s => {
    s.settings.savedViews = (s.settings.savedViews ?? []).filter(v => v.id !== vid);
  });
export const saveAccessPreset = (
  w: Workspace,
  preset: AccessPreset,
  additions: Partial<Catalogs> = {}
) =>
  editActive(w, s => {
    for (const k of Object.keys(additions) as (keyof Catalogs)[])
      (s.catalogs[k] as { id: string }[]).push(...(additions[k] ?? []));
    s.settings.presets ??= {};
    s.settings.presets.accesses = [
      ...(s.settings.presets.accesses ?? []).filter(v => v.id !== preset.id),
      preset,
    ];
  });
export const saveActivityPreset = (w: Workspace, preset: ActivityPreset) =>
  editActive(w, s => {
    s.settings.presets ??= {};
    s.settings.presets.activities = [
      ...(s.settings.presets.activities ?? []).filter(v => v.id !== preset.id),
      preset,
    ];
  });
export const deletePreset = (
  w: Workspace,
  kind: "activities" | "accesses" | "agendas",
  pid: string
) =>
  editActive(w, s => {
    const p = s.settings.presets;
    if (!p) return;
    if (kind === "accesses") {
      if (p.activities?.some(x => x.accessPresetIds?.includes(pid)))
        invalid(
          "La plantilla está vinculada a una plantilla de actividad. Retira primero ese vínculo."
        );
      p.accesses = p.accesses?.filter(x => x.id !== pid) ?? [];
    } else if (kind === "activities") p.activities = p.activities?.filter(x => x.id !== pid) ?? [];
    else p.agendas = p.agendas?.filter(x => x.id !== pid) ?? [];
  });
export const createFromPreset = (w: Workspace, title: string, pid: string) =>
  editActive(w, s => {
    const p =
      s.settings.presets?.activities?.find(x => x.id === pid) ?? invalid("La plantilla no existe.");
    const { kind, priority, notes, tags } = p;
    const a: Activity = {
      id: id(),
      title: required(title),
      priority: priority ?? "normal",
      availability: "unrestricted",
      parts: (p.parts ?? []).map(x => ({ ...x, id: id() })),
      accesses: (p.accessPresetIds ?? []).map(i => ({
        ...s.settings.presets!.accesses!.find(x => x.id === i)!.access,
        id: id(),
      })),
      executions: [],
      sessions: [],
      ...(kind ? { kind } : {}),
      ...(notes ? { notes } : {}),
      ...(tags ? { tags } : {}),
    };
    s.activities.push(a);
  });
export const editSettings = (w: Workspace, patch: Partial<Settings>) =>
  editActive(w, s => {
    Object.assign(s.settings, patch);
  });
