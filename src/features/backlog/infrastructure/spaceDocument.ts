import type { Activity, QuestData } from "../../../shared/kernel/quest";
import {
  splitExecutionRecords,
  restoreExecutionDocument,
  type ExecutionEntry,
} from "./executionDocument";
import { requireRule } from "../domain/model/rules";
type StoredActivity = Omit<Activity, "copies" | "playthroughs" | "progress"> & {
  accesses: Activity["copies"];
  progress: {
    checkpoint: string;
    lastPlayedAt: string | null;
    completionBaseline: number;
    replayAdjustment: number;
  };
};
type PendingConversion = {
  histories: { activityId: string; records: Activity["playthroughs"] }[];
  missions: QuestData["missions"];
  rules: QuestData["scheduleRules"];
  overrides: QuestData["scheduleOverrides"];
};
export interface SpaceDocument {
  format: "backlog-quest-space";
  schemaVersion: 4;
  meta: QuestData["meta"];
  settings: QuestData["preferences"];
  catalogs: Omit<QuestData["catalogs"], "platforms" | "ownership" | "deviceKinds"> & {
    channels: QuestData["catalogs"]["platforms"];
    accessMethods: string[];
    resourceKinds: string[];
    resources: QuestData["platforms"];
  };
  activities: StoredActivity[];
  queue: QuestData["queue"];
  executions: ExecutionEntry[];
  events: QuestData["activityLog"];
  /** Branch-only migration staging, never used for new execution writes. */
  pendingConversion?: PendingConversion;
}

function completedCount(entries: ExecutionEntry[], activityId: string) {
  return entries.filter(
    item => item.activityId === activityId && item.execution.completion === "activity"
  ).length;
}
function storeActivity(game: Activity, executions: ExecutionEntry[]): StoredActivity {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- omit history stored in executions or pending conversion
  const { playthroughs, copies, progress, ...details } = game;
  return {
    ...details,
    accesses: copies,
    progress: {
      checkpoint: progress.chapter,
      lastPlayedAt: progress.lastPlayedAt,
      // Baseline holds existing aggregate facts; managed closures are counted from their record.
      completionBaseline: progress.completions - completedCount(executions, game.id),
      replayAdjustment: progress.replays - Math.max(0, progress.completions - 1),
    },
  };
}

export function encodeSpaceDocument(data: QuestData): SpaceDocument {
  const stripped = splitExecutionRecords(data);
  const executions = stripped.executions;
  const {
    platforms: channels,
    ownership: accessMethods,
    deviceKinds: resourceKinds,
    ...catalog
  } = data.catalogs;
  const pendingConversion = {
    histories: stripped.games
      .filter(game => game.playthroughs.length)
      .map(game => ({ activityId: game.id, records: game.playthroughs })),
    missions: stripped.missions,
    rules: stripped.scheduleRules,
    overrides: stripped.scheduleOverrides,
  };
  const hasLegacy = Object.values(pendingConversion).some(items => items.length);
  return {
    format: "backlog-quest-space",
    schemaVersion: 4,
    meta: data.meta,
    settings: data.preferences,
    catalogs: { ...catalog, channels, accessMethods, resourceKinds, resources: data.platforms },
    activities: stripped.games.map(game => storeActivity(game, executions)),
    queue: data.queue,
    executions,
    events: data.activityLog,
    ...(hasLegacy ? { pendingConversion } : {}),
  };
}

export function serializeSpaceDocument(data: QuestData, indent?: number) {
  return JSON.stringify(encodeSpaceDocument(data), null, indent);
}

function restoreActivity(
  game: StoredActivity,
  executions: ExecutionEntry[],
  pending?: PendingConversion
): Activity {
  const { accesses, progress, ...details } = game;
  requireRule(
    Array.isArray(accesses) &&
      progress &&
      Number.isFinite(progress.completionBaseline) &&
      Number.isFinite(progress.replayAdjustment),
    "invalid",
    "Actividad del espacio inválida."
  );
  const completions = progress.completionBaseline + completedCount(executions, game.id);
  return {
    ...details,
    copies: accesses,
    progress: {
      chapter: progress.checkpoint,
      lastPlayedAt: progress.lastPlayedAt,
      completions,
      replays: Math.max(0, completions - 1) + progress.replayAdjustment,
    },
    playthroughs: pending?.histories.find(item => item.activityId === game.id)?.records ?? [],
  };
}

/** Decode into the application's in-memory read projection. No second persistent schema is authored. */
export function decodeSpaceDocument(value: unknown): {
  data: QuestData;
  executions: ExecutionEntry[];
} {
  const doc = value as SpaceDocument;
  requireRule(
    doc &&
      doc.format === "backlog-quest-space" &&
      doc.schemaVersion === 4 &&
      doc.meta &&
      doc.settings &&
      doc.catalogs &&
      Array.isArray(doc.activities) &&
      Array.isArray(doc.queue) &&
      Array.isArray(doc.executions) &&
      Array.isArray(doc.events),
    "invalid",
    "Documento de espacio inválido."
  );
  const { channels, resources, accessMethods, resourceKinds, ...catalogs } = doc.catalogs;
  requireRule(
    [
      channels,
      resources,
      accessMethods,
      resourceKinds,
      catalogs.statuses,
      catalogs.priorities,
      catalogs.queueStates,
    ].every(Array.isArray),
    "invalid",
    "Catálogos del espacio inválidos."
  );
  const pending = doc.pendingConversion;
  requireRule(
    !pending ||
      [pending.histories, pending.missions, pending.rules, pending.overrides].every(Array.isArray),
    "invalid",
    "Datos pendientes de conversión inválidos."
  );
  if (pending) {
    const ids = pending.histories.map(item => item.activityId);
    requireRule(
      new Set(ids).size === ids.length &&
        pending.histories.every(
          item =>
            doc.activities.some(game => game.id === item.activityId) &&
            Array.isArray(item.records) &&
            item.records.every(record => !record.execution)
        ),
      "invalid",
      "Historial pendiente duplicado o fuera del espacio."
    );
  }
  const data: QuestData = {
    schemaVersion: 2,
    meta: doc.meta,
    preferences: doc.settings,
    catalogs: {
      ...catalogs,
      platforms: channels,
      ownership: accessMethods,
      deviceKinds: resourceKinds,
    },
    platforms: resources,
    games: doc.activities.map(game => restoreActivity(game, doc.executions, pending)),
    queue: doc.queue,
    missions: pending?.missions ?? [],
    scheduleRules: pending?.rules ?? [],
    scheduleOverrides: pending?.overrides ?? [],
    activityLog: doc.events,
  };
  return { data, executions: doc.executions };
}
export function restoreSpaceExecutions(data: QuestData, executions: ExecutionEntry[]) {
  return restoreExecutionDocument(data, executions);
}
