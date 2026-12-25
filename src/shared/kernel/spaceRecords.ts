import type { Activity, ActivityVariant, QuestData, QueueItem } from "./quest";
import type { Journey } from "./journeyModel";
import { deviceLabel } from "./questSelectors";

/** Read models carry labels; stored access and queue records carry identities instead. */
export type StoredAccess = Omit<
  ActivityVariant,
  "platformId" | "library" | "ownership" | "deviceIds" | "device"
> & {
  channelId?: string;
  accessMethod?: string;
  resourceIds: string[];
};
export type StoredActivity = Omit<Activity, "copies" | "playthroughs" | "progress"> & {
  accesses: StoredAccess[];
  journeys: Journey[];
  progress: { checkpoint: string; lastPlayedAt: string | null; untrackedCompletions: number };
};
export type StoredQueueEntry = Omit<
  QueueItem,
  "gameId" | "preferredCopyId" | "preferredDevice" | "preferredDeviceId"
> & {
  activityId: string;
  preferredAccessId: string | null;
  preferredResourceId?: string;
};
export type StoredCatalogs = Omit<
  QuestData["catalogs"],
  "platforms" | "ownership" | "deviceKinds"
> & {
  channels: QuestData["catalogs"]["platforms"];
  accessMethods: string[];
  resourceKinds: string[];
  resources: QuestData["platforms"];
};

export const SPACE_FORMAT = "backlog-quest-space";
export const SPACE_VERSION = 5;

export interface SpaceDocument {
  format: typeof SPACE_FORMAT;
  schemaVersion: typeof SPACE_VERSION;
  meta: QuestData["meta"];
  settings: QuestData["preferences"];
  catalogs: StoredCatalogs;
  activities: StoredActivity[];
  queue: StoredQueueEntry[];
  events: QuestData["activityLog"];
}

export function isJourneyClosed(
  journey: Journey
): journey is Extract<Journey, { snapshot: unknown }> {
  return ["finished", "completed", "abandoned"].includes(journey.state);
}
export function trackedCompletions(activity: Activity) {
  return activity.playthroughs.filter(play => play.execution?.completion === "activity").length;
}
export function storeAccess(access: ActivityVariant): StoredAccess {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- display names are reconstructed from catalog IDs
  const { platformId, ownership, deviceIds, library, device, ...fields } = access;
  return {
    ...fields,
    channelId: platformId,
    accessMethod: ownership || undefined,
    resourceIds: deviceIds ?? [],
  };
}
export function restoreAccess(access: StoredAccess, catalogs: StoredCatalogs): ActivityVariant {
  const { channelId, accessMethod, resourceIds, ...fields } = access;
  return {
    ...fields,
    platformId: channelId,
    library: catalogs.channels.find(item => item.id === channelId)?.name ?? "",
    ownership: accessMethod ?? "",
    deviceIds: resourceIds,
    device: resourceIds.length ? deviceLabel({ platforms: catalogs.resources }, resourceIds) : "",
  };
}
export function storeActivity(activity: Activity): StoredActivity {
  const { copies, playthroughs, progress, ...details } = activity;
  const journeys = playthroughs.map(play => {
    if (!play.execution || play.execution.id !== play.id)
      throw new Error("El recorrido carece de su registro canónico: " + play.id);
    return play.execution;
  });
  const untrackedCompletions = progress.completions - trackedCompletions(activity);
  if (!Number.isSafeInteger(untrackedCompletions) || untrackedCompletions < 0)
    throw new Error("Las terminaciones no pueden ser inferiores al historial registrado.");
  return {
    ...details,
    accesses: copies.map(storeAccess),
    journeys,
    progress: {
      checkpoint: progress.chapter,
      lastPlayedAt: progress.lastPlayedAt,
      untrackedCompletions,
    },
  };
}
export function restoreActivity(activity: StoredActivity, catalogs: StoredCatalogs): Activity {
  const { accesses, journeys, progress, ...details } = activity;
  const completions =
    progress.untrackedCompletions + journeys.filter(item => item.completion === "activity").length;
  return {
    ...details,
    copies: accesses.map(access => restoreAccess(access, catalogs)),
    playthroughs: [],
    progress: {
      chapter: progress.checkpoint,
      lastPlayedAt: progress.lastPlayedAt,
      completions,
      replays: Math.max(0, completions - 1),
    },
  };
}
export function storeCatalogs(data: Pick<QuestData, "catalogs" | "platforms">): StoredCatalogs {
  const {
    platforms: channels,
    ownership: accessMethods,
    deviceKinds: resourceKinds,
    ...catalogs
  } = data.catalogs;
  return { ...catalogs, channels, accessMethods, resourceKinds, resources: data.platforms };
}
export function restoreCatalogs(stored: StoredCatalogs): Pick<QuestData, "catalogs" | "platforms"> {
  const { channels, accessMethods, resourceKinds, resources, ...catalogs } = stored;
  return {
    catalogs: {
      ...catalogs,
      platforms: channels,
      ownership: accessMethods,
      deviceKinds: resourceKinds,
    },
    platforms: resources,
  };
}
export function storeQueue(item: QueueItem): StoredQueueEntry {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the preferred resource label is a projection
  const { gameId, preferredCopyId, preferredDeviceId, preferredDevice, ...fields } = item;
  return {
    ...fields,
    activityId: gameId,
    preferredAccessId: preferredCopyId,
    preferredResourceId: preferredDeviceId,
  };
}
export function restoreQueue(item: StoredQueueEntry, catalogs: StoredCatalogs): QueueItem {
  const { activityId, preferredAccessId, preferredResourceId, ...details } = item;
  return {
    ...details,
    gameId: activityId,
    preferredCopyId: preferredAccessId,
    preferredDeviceId: preferredResourceId,
    preferredDevice:
      catalogs.resources.find(resource => resource.id === preferredResourceId)?.name ?? "",
  };
}
