import type { ActivityItem, QuestData, QueueItem, QueueState } from "../../../shared/kernel/quest";
import { nextGeneratedId } from "../../../shared/kernel/questSelectors";

function nowIso(): string {
  return new Date().toISOString();
}

function touch(data: QuestData): QuestData {
  const queue = data.queue.map(item => {
    if (!["queued", "blocked"].includes(item.state)) return item;
    const game = data.games.find(candidate => candidate.id === item.gameId);
    if (!game?.dependencies.length)
      return item.state === "blocked" ? { ...item, state: "queued" as const } : item;
    const unresolved = game.dependencies.some(dependencyId => {
      const dependency = data.games.find(candidate => candidate.id === dependencyId);
      return dependency && !["Terminado", "Completado"].includes(dependency.status);
    });
    return { ...item, state: unresolved ? ("blocked" as const) : ("queued" as const) };
  });
  return { ...data, queue, meta: { ...data.meta, updatedAt: nowIso() } };
}

function withActivity(data: QuestData, item: Omit<ActivityItem, "id" | "at">): QuestData {
  const activity: ActivityItem = {
    id: nextGeneratedId(
      "A",
      data.activityLog.map(item => item.id)
    ),
    at: nowIso(),
    ...item,
  };
  return {
    ...data,
    activityLog: [activity, ...data.activityLog].slice(0, 200),
  };
}

function applyPinnedPositions(queue: QueueItem[]): QueueItem[] {
  const sorted = [...queue].sort((a, b) => a.position - b.position);
  const pinned = sorted
    .filter(item => item.pinned && item.pinnedPosition)
    .sort((a, b) => (a.pinnedPosition ?? 9999) - (b.pinnedPosition ?? 9999));
  const free = sorted.filter(item => !item.pinned || !item.pinnedPosition);
  const result: QueueItem[] = [];
  let freeIndex = 0;
  for (let position = 1; position <= sorted.length; position += 1) {
    const pinnedItem = pinned.find(item => item.pinnedPosition === position);
    result.push(pinnedItem ?? free[freeIndex++]);
  }
  while (freeIndex < free.length) result.push(free[freeIndex++]);
  return result.filter(Boolean).map((item, index) => ({ ...item, position: index + 1 }));
}

function moveQueue(
  queue: QueueItem[],
  gameId: string,
  targetPosition: number,
  state: QueueState,
  patch: Partial<QueueItem> = {}
): QueueItem[] {
  const ordered = [...queue].sort((a, b) => a.position - b.position);
  const existing = ordered.find(item => item.gameId === gameId);
  if (!existing) return ordered;
  const without = ordered.filter(item => item.gameId !== gameId);
  const target = Math.max(1, Math.min(targetPosition, without.length + 1));
  without.splice(target - 1, 0, { ...existing, ...patch, state, position: target });
  return applyPinnedPositions(without.map((item, index) => ({ ...item, position: index + 1 })));
}

export function moveQueueOneStep(data: QuestData, gameId: string, direction: -1 | 1): QuestData {
  const current = data.queue.find(item => item.gameId === gameId);
  if (!current) return data;
  return moveQueueToPosition(data, gameId, current.position + direction);
}

export function moveQueueToPosition(
  data: QuestData,
  gameId: string,
  targetPosition: number
): QuestData {
  const current = data.queue.find(item => item.gameId === gameId);
  if (!current || current.pinned) return data;
  const normalizedTarget = Math.max(1, Math.min(Math.round(targetPosition), data.queue.length));
  if (normalizedTarget === current.position) return data;
  const queue = moveQueue(data.queue, gameId, normalizedTarget, current.state);
  return touch(
    withActivity(
      { ...data, queue },
      {
        type: "queue-moved",
        gameId,
        missionId: null,
        description: `Se ajustó manualmente la posición de ${data.games.find(game => game.id === gameId)?.title ?? gameId}.`,
      }
    )
  );
}

/** Reserve/release the current manual slot without moving or changing the activity. */
export function setQueuePinned(data: QuestData, gameId: string, pinned: boolean): QuestData {
  const item = data.queue.find(entry => entry.gameId === gameId);
  if (!item || item.pinned === pinned) return data;
  const queue = data.queue.map(entry =>
    entry.gameId === gameId
      ? { ...entry, pinned, pinnedPosition: pinned ? entry.position : null }
      : entry
  );
  const title = data.games.find(game => game.id === gameId)?.title ?? gameId;
  return withActivity(
    { ...data, queue, meta: { ...data.meta, updatedAt: nowIso() } },
    {
      type: pinned ? "queue-pinned" : "queue-unpinned",
      gameId,
      missionId: null,
      description: pinned
        ? `${title}: posición ${item.position} fijada.`
        : `${title}: posición ${item.position} liberada.`,
    }
  );
}

export function updatePreferences(
  data: QuestData,
  patch: Partial<QuestData["preferences"]>
): QuestData {
  return touch({ ...data, preferences: { ...data.preferences, ...patch } });
}
