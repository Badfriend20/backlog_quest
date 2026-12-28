import type { Activity, QuestData, QueueItem } from "./quest";
import type { ExecutionContext } from "./journeyModel";
import {
  compatibleResourceIds,
  resolveCopyPlatform,
  selectableCopyDeviceIds,
} from "./questSelectors";

export type QueueDeviceSelection =
  { mode: "auto" } | { mode: "assigned"; deviceId: string; copyId?: string; link?: boolean };

export interface QueueDeviceEdit {
  gameId: string;
  selection: QueueDeviceSelection;
}

/** Channel-compatible copies; a new link is always an explicit individual action. */
export function compatibleQueueCopies(data: QuestData, game: Activity, deviceId: string) {
  return game.copies.filter(copy => {
    const channel = resolveCopyPlatform(data.catalogs.platforms, copy.platformId, copy.library);
    return (
      !copy.retired &&
      channel?.active !== false &&
      compatibleResourceIds(data, channel?.id).includes(deviceId)
    );
  });
}

export function linkedQueueCopies(data: QuestData, game: Activity, deviceId: string) {
  return compatibleQueueCopies(data, game, deviceId).filter(copy =>
    selectableCopyDeviceIds(data, copy).includes(deviceId)
  );
}

export function canAssignQueueDevice(data: QuestData, game: Activity, deviceId: string) {
  return (
    data.platforms.some(device => device.id === deviceId && device.active) &&
    (!game.copies.length || linkedQueueCopies(data, game, deviceId).length > 0)
  );
}

export function queueAssignedContext(
  data: QuestData,
  game: Activity,
  item: QueueItem
): ExecutionContext | undefined {
  if (!item.deviceFixed || !item.preferredDeviceId) return undefined;
  const deviceId = item.preferredDeviceId;
  if (!canAssignQueueDevice(data, game, deviceId)) return undefined;
  const copies = linkedQueueCopies(data, game, deviceId);
  const defaultCopy = copies.length === 1 ? copies[0] : undefined;
  const copy = item.preferredCopyId
    ? copies.find(entry => entry.id === item.preferredCopyId)
    : defaultCopy;
  if (item.preferredCopyId && !copy) return undefined;
  return { accessId: copy?.id, resourceId: deviceId };
}
