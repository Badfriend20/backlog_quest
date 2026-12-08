import type { Activity, QuestData, QueueFilters } from "../../../shared/kernel/quest";
import {
  sortedQueue,
  normalize,
  gameSearchText,
  unresolvedDependencies,
  copyDeviceIds,
  resolveCopyPlatform,
} from "../../../shared/kernel/questSelectors";
import { localDateKey } from "../../../shared/kernel/rotationPreferences";
function matchesAccess(data: QuestData, game: Activity, filters: QueueFilters) {
  return (
    (!filters.channel && !filters.resource) ||
    game.copies.some(
      copy =>
        (!filters.channel ||
          resolveCopyPlatform(data.catalogs.platforms, copy.platformId, copy.library)?.id ===
            filters.channel) &&
        (!filters.resource || copyDeviceIds(data, copy).includes(filters.resource))
    )
  );
}
function matchesMetadata(game: Activity, filters: QueueFilters) {
  return (
    (filters.showPrivate || !game.private) &&
    (filters.showArchived || !game.archived) &&
    (!filters.query || gameSearchText(game).includes(normalize(filters.query))) &&
    (!filters.priority || game.priority === filters.priority) &&
    (!filters.tag || game.tags.includes(filters.tag))
  );
}
function matchesAvailability(
  data: QuestData,
  game: Activity,
  item: QuestData["queue"][number],
  filters: QueueFilters,
  day: string
) {
  const blocked = unresolvedDependencies(data, game).length > 0;
  if ((filters.dependency === "blocked" && !blocked) || (filters.dependency === "ready" && blocked))
    return false;
  const date = [item.availableFrom, game.availableFrom]
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);
  if (
    (filters.dateFrom && (!date || date < filters.dateFrom)) ||
    (filters.dateTo && (!date || date > filters.dateTo))
  )
    return false;
  const future = Boolean(date && date > day);
  return filters.availability === "all" || (filters.availability === "future" ? future : !future);
}
export function filteredQueue(data: QuestData, filters: QueueFilters, day = localDateKey()) {
  const games = new Map(data.games.map(game => [game.id, game]));
  return sortedQueue(data).filter(item => {
    const game = games.get(item.gameId);
    return Boolean(
      game &&
      (!filters.state || item.state === filters.state) &&
      matchesMetadata(game, filters) &&
      matchesAccess(data, game, filters) &&
      matchesAvailability(data, game, item, filters, day)
    );
  });
}
