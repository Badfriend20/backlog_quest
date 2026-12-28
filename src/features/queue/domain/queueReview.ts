import type { QuestData, QueueItem } from "../../../shared/kernel/quest";

export type QueueReviewOrder = "manual" | "title" | "priority" | "device";
export const AUTO_DEVICE = "@auto";

export function reviewQueue(
  data: QuestData,
  items: QueueItem[],
  order: QueueReviewOrder,
  device: string
) {
  const games = new Map(data.games.map(game => [game.id, game]));
  const devices = new Map(data.platforms.map(resource => [resource.id, resource.name]));
  const priorities = new Map(
    data.catalogs.priorities.map((priority, index) => [priority.label, index])
  );
  const title = (item: QueueItem) => games.get(item.gameId)?.title ?? "";
  const deviceName = (item: QueueItem) =>
    item.deviceFixed ? (devices.get(item.preferredDeviceId ?? "") ?? "") : "";
  const filtered = items.filter(
    item =>
      !device ||
      (device === AUTO_DEVICE
        ? !item.deviceFixed
        : item.deviceFixed && item.preferredDeviceId === device)
  );
  const byTitle = (a: QueueItem, b: QueueItem) =>
    title(a).localeCompare(title(b), "es") || a.position - b.position;
  if (order === "title") return filtered.sort(byTitle);
  if (order === "priority")
    return filtered.sort(
      (a, b) =>
        (priorities.get(games.get(a.gameId)?.priority ?? "") ?? Infinity) -
          (priorities.get(games.get(b.gameId)?.priority ?? "") ?? Infinity) || byTitle(a, b)
    );
  if (order === "device")
    return filtered.sort(
      (a, b) =>
        Number(!a.deviceFixed) - Number(!b.deviceFixed) ||
        deviceName(a).localeCompare(deviceName(b), "es") ||
        byTitle(a, b)
    );
  return filtered;
}
