import type { QuestData } from "../../../shared/kernel/quest";
import {
  SPACE_FORMAT,
  SPACE_VERSION,
  type SpaceDocument,
  storeActivity,
  storeCatalogs,
  storeQueue,
  restoreActivity,
  restoreCatalogs,
  restoreQueue,
} from "../../../shared/kernel/spaceRecords";
import { inspectIntegrity } from "../../../shared/kernel/integrity";
import { inspectModel } from "../domain/model/integrity";
import { executionModel } from "../application/executionModel";
import { restoreExecutionDocument } from "./executionDocument";
import { assertSpaceDocument } from "./spaceValidation";

export function encodeSpaceDocument(data: QuestData): SpaceDocument {
  return {
    format: SPACE_FORMAT,
    schemaVersion: SPACE_VERSION,
    meta: data.meta,
    settings: data.preferences,
    catalogs: storeCatalogs(data),
    activities: data.games.map(storeActivity),
    queue: data.queue.map(storeQueue),
    events: data.activityLog,
  };
}
export function serializeSpaceDocument(data: QuestData, indent?: number) {
  const doc = encodeSpaceDocument(data);
  // Validate the very document we will write. The last good backup is untouched on error.
  decodeSpaceDocument(doc);
  return JSON.stringify(doc, null, indent);
}

/** No version dispatch, guesses, repairs or legacy field inference. */
export function decodeSpaceDocument(value: unknown): QuestData {
  assertSpaceDocument(value);
  const data: QuestData = {
    schemaVersion: SPACE_VERSION,
    meta: value.meta,
    preferences: value.settings,
    ...restoreCatalogs(value.catalogs),
    games: value.activities.map(activity => restoreActivity(activity, value.catalogs)),
    queue: value.queue.map(item => restoreQueue(item, value.catalogs)),
    missions: [],
    scheduleRules: [],
    scheduleOverrides: [],
    activityLog: value.events,
  };
  const projected = restoreExecutionDocument(data, value.activities);
  const issues = inspectIntegrity(projected).filter(issue => issue.severity === "error");
  if (issues.length) throw new Error(issues[0].path + ": " + issues[0].message);
  const modelIssues = inspectModel(executionModel(projected));
  if (modelIssues.length) throw new Error(modelIssues[0].path + ": " + modelIssues[0].message);
  return projected;
}
