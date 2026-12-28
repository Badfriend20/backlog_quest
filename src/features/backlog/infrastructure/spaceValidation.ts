import {
  SPACE_FORMAT,
  SPACE_VERSION,
  type SpaceDocument,
} from "../../../shared/kernel/spaceRecords";
import { validCover } from "../../../shared/kernel/activityTools";
import {
  exportableSettings,
  validatePortableSettings,
} from "../../../shared/kernel/portableSettings";
import type { AppPreferences } from "../../../shared/kernel/quest";

type Check = (value: unknown) => boolean;
type Fields = Record<string, Check>;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const str: Check = v => typeof v === "string";
const id: Check = v => typeof v === "string" && !!v.trim() && v.trim() === v;
const bool: Check = v => typeof v === "boolean";
const num: Check = v => typeof v === "number" && Number.isFinite(v);
const natural: Check = v => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const positive: Check = v => natural(v) && Number(v) > 0;
const one =
  (...choices: unknown[]): Check =>
  v =>
    choices.includes(v);
const optional =
  (check: Check): Check =>
  v =>
    v === undefined || check(v);
const nullable =
  (check: Check): Check =>
  v =>
    v === null || check(v);
const array =
  (check: Check): Check =>
  v =>
    Array.isArray(v) && v.every(check);
const shape =
  (fields: Fields): Check =>
  v =>
    isRecord(v) &&
    Object.entries(fields).every(([key, check]) => check(v[key])) &&
    Object.keys(v).every(key => Object.hasOwn(fields, key));
const strings = array(str);
const ids = array(id);
const cover = optional(v => typeof v === "string" && validCover(v));
const slot = one("first", "second", "secondary", "flexible");
const scope: Check = v =>
  shape({ kind: one("activity") })(v) ||
  shape({ kind: one("content"), contentId: id })(v) ||
  shape({
    kind: one("historical-content"),
    title: id,
    contentKind: optional(one("main", "extra", "custom")),
  })(v);
const context = shape({ accessId: optional(nullable(id)), resourceId: optional(nullable(id)) });
const snapshot = shape({
  scopeTitle: id,
  accessLabel: optional(str),
  channelName: optional(str),
  accessMethodName: optional(str),
  resourceName: optional(str),
});
const agenda = shape({
  slots: array(shape({ weekday: natural, slotId: slot })),
  durationMin: positive,
  durationMax: positive,
  exceptions: array(
    shape({
      id,
      date: str,
      slotId: slot,
      action: one("add", "skip"),
      changeId: optional(id),
      notes: optional(str),
      durationMin: optional(positive),
      durationMax: optional(positive),
    })
  ),
});
const journeyFields = shape({
  id,
  ordinal: positive,
  state: one("planned", "active", "paused", "deferred", "finished", "completed", "abandoned"),
  scope,
  context,
  previousContexts: array(shape({ endedOn: str, context, snapshot })),
  startedOn: optional(str),
  endedOn: optional(str),
  notes: optional(str),
  checkpoint: optional(str),
  agenda: optional(agenda),
  completion: optional(one("activity", "content", "none")),
  snapshot: optional(snapshot),
});
const journey: Check = v => {
  if (!isRecord(v) || !journeyFields(v)) return false;
  const closed = ["finished", "completed", "abandoned"].includes(String(v.state));
  if (closed) return v.completion !== undefined && v.snapshot !== undefined;
  return v.completion === undefined && v.snapshot === undefined && v.endedOn === undefined;
};
const access = shape({
  id,
  channelId: optional(id),
  accessMethod: optional(id),
  resourceIds: ids,
  retired: optional(bool),
  status: str,
  priority: str,
  idealSession: str,
  crossCopyProgress: one("shared", "separate", "partial", "unknown"),
  notes: str,
});
const content = shape({
  id,
  title: id,
  type: one("campaign", "dlc", "replay", "custom"),
  status: one("not-started", "active", "paused", "finished", "completed", "abandoned"),
  notes: str,
  retired: optional(bool),
});
const activity = shape({
  id,
  title: id,
  type: str,
  status: str,
  priority: str,
  suggestedSession: str,
  private: bool,
  notes: str,
  tags: strings,
  accesses: array(access),
  journeys: array(journey),
  contents: array(content),
  dependencies: ids,
  availableFrom: nullable(str),
  favorite: optional(bool),
  archived: optional(bool),
  cover,
  progress: shape({ checkpoint: str, lastPlayedAt: nullable(str), untrackedCompletions: natural }),
  sessions: optional(array(shape({ id, date: str, minutes: positive, notes: str }))),
  goals: optional(array(shape({ id, title: id, done: bool }))),
  customFields: optional(
    array(
      shape({
        id,
        label: id,
        value: str,
        type: optional(one("text", "number", "date", "boolean", "select")),
        options: optional(strings),
      })
    )
  ),
  measuredProgress: optional(shape({ unit: str, current: optional(num), target: optional(num) })),
});
const labeled = { id, label: id, description: str };
const catalog = shape({
  channels: array(
    shape({ id, name: id, active: bool, compatibleResourceIds: optional(ids), cover })
  ),
  resources: array(
    shape({ id, name: id, active: bool, kind: str, priority: str, notes: str, cover })
  ),
  accessMethods: ids,
  resourceKinds: strings,
  statuses: array(shape({ ...labeled, color: str })),
  priorities: array(shape(labeled)),
  queueStates: array(shape(labeled)),
});
const queue = shape({
  activityId: id,
  position: positive,
  state: one(
    "active",
    "queued",
    "paused",
    "deferred",
    "replay",
    "replay-later",
    "archived",
    "low-interest",
    "blocked",
    "wishlist"
  ),
  preferredAccessId: nullable(id),
  preferredResourceId: optional(id),
  deviceFixed: optional(bool),
  preferredSlotId: str,
  replayIntent: one("yes", "maybe", "no", "unknown"),
  availableFrom: nullable(str),
  pinned: bool,
  pinnedPosition: nullable(positive),
  deferredAt: nullable(str),
  reason: str,
});
const event = shape({
  id,
  type: str,
  gameId: nullable(id),
  missionId: nullable(id),
  at: str,
  description: str,
});
const settings: Check = v => {
  if (!isRecord(v)) return false;
  const prefs = v as unknown as AppPreferences;
  const fields = [
    "theme",
    "customTheme",
    "vocabularyProfile",
    "customVocabulary",
    "hidePrivateByDefault",
    "activeView",
    "activeSlotProfileId",
    "slotProfiles",
    "secondarySlotLabel",
    "flexibleSlotLabel",
    "queueDisplayCount",
    "deferPosition",
    "scheduleWeeks",
    "weekStartsOn",
    "compactCards",
    "showTooltips",
    "confirmDestructiveActions",
    "autoSuggestNext",
    "rules",
    "quickCopyPresetsReady",
    "quickCopyPresets",
    "ownershipDisplayRules",
  ];
  if (!fields.every(key => Object.hasOwn(v, key))) return false;
  try {
    validatePortableSettings(exportableSettings(prefs));
  } catch {
    return false;
  }
  return (
    strings(prefs.rules) &&
    bool(prefs.quickCopyPresetsReady) &&
    array(isRecord)(prefs.quickCopyPresets) &&
    isRecord(prefs.ownershipDisplayRules) &&
    [
      "periodGoals",
      "smartCollections",
      "savedThemes",
      "activityTemplates",
      "missionTemplates",
    ].every(key => v[key] === undefined || array(isRecord)(v[key])) &&
    (prefs.queueFilters === undefined || isRecord(prefs.queueFilters)) &&
    one(
      "dashboard",
      "queue",
      "library",
      "schedule",
      "history",
      "platforms",
      "settings"
    )(prefs.activeView)
  );
};
const root = shape({
  format: one(SPACE_FORMAT),
  schemaVersion: one(SPACE_VERSION),
  meta: shape({ title: id, createdAt: str, updatedAt: str, source: str, notes: str }),
  settings,
  catalogs: catalog,
  activities: array(activity),
  queue: array(queue),
  events: array(event),
});

export function assertSpaceDocument(value: unknown): asserts value is SpaceDocument {
  if (!isRecord(value) || value.format !== SPACE_FORMAT || value.schemaVersion !== SPACE_VERSION)
    throw new Error(
      "Se requiere un documento de Backlog Quest v5. Si tienes un respaldo anterior, solicita su conversión por separado."
    );
  if (!root(value)) {
    const sections: Record<string, Check> = {
      settings,
      catalogs: catalog,
      activities: array(activity),
      queue: array(queue),
      events: array(event),
    };
    const section = Object.entries(sections).find(([key, check]) => !check(value[key]))?.[0];
    throw new Error("Documento de espacio inválido" + (section ? ": " + section : "") + ".");
  }
}
