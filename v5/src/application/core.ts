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
import { canUse, eligibility, localDay, sameContext, snapshotFor } from "../domain/compatibility";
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
    activityOf(s, aid);
    s.activities = s.activities.filter(a => a.id !== aid);
    for (const a of s.activities)
      if (a.dependencyIds) a.dependencyIds = a.dependencyIds.filter(i => i !== aid);
    s.planning.queue = s.planning.queue.filter(q => q.activityId !== aid);
    // Event facts retain historical IDs and description, not a live relation.
  });
export const savePart = (w: Workspace, aid: string, p: Part) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
    const value = { ...p, title: required(p.title) };
    const idx = a.parts.findIndex(x => x.id === p.id);
    if (idx < 0) a.parts.push(value);
    else a.parts[idx] = value;
  });
export const deletePart = (w: Workspace, aid: string, pid: string) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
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
export const createRun = (
  w: Workspace,
  aid: string,
  draft: NewRun,
  mode: "planned" | "active" | "closed",
  past?: { result: Result; closedOn?: string }
) =>
  editActive(w, s => {
    const a = activityOf(s, aid);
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
      if (startedOn) x.startedOn = startedOn;
      if (past!.closedOn) x.closedOn = past!.closedOn;
      x.result = past!.result;
      x.snapshot = snap(s, a, x);
    }
    a.executions.push(x);
  });
export const pauseRun = (w: Workspace, aid: string, rid: string) =>
  editActive(w, s => {
    const x = runOf(activityOf(s, aid), rid);
    if (x.state !== "active") invalid("Solo se puede pausar una ejecución en curso.");
    x.state = "paused";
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
  });
export const changeRunContext = (
  w: Workspace,
  aid: string,
  rid: string,
  context: Context,
  mode: "change" | "correct",
  continuity: boolean,
  day?: string
) =>
  editActive(w, s => {
    const a = activityOf(s, aid),
      x = runOf(a, rid);
    if (sameContext(x.context, context)) return;
    if (x.state === "closed" && mode !== "correct")
      invalid("Un hecho cerrado solo puede corregirse.");
    if (x.state === "planned") {
      x.context = context;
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
export const saveAccessPreset = (w: Workspace, preset: AccessPreset) =>
  editActive(w, s => {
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
