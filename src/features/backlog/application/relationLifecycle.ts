import type { QuestData } from "../../../shared/kernel/quest";
import {
  retireAccess,
  restoreAccess,
  retireContent,
  restoreContent,
} from "../domain/model/catalog";
import { getActivity } from "../domain/model/rules";
import { executionModel } from "./executionModel";

/** Retirement keeps the identity, historical snapshots and all existing relationships. */
export function setRelationRetired(
  data: QuestData,
  activityId: string,
  kind: "copy" | "content",
  id: string,
  retired: boolean
): QuestData {
  const model = executionModel(data);
  const commands = {
    copy: { retire: retireAccess, restore: restoreAccess },
    content: { retire: retireContent, restore: restoreContent },
  };
  const next = commands[kind][retired ? "retire" : "restore"](model, activityId, id);
  const activity = getActivity(next, activityId);
  return {
    ...data,
    games: data.games.map(game =>
      game.id !== activityId
        ? game
        : {
            ...game,
            copies: game.copies.map(copy =>
              copy.id === id && kind === "copy"
                ? { ...copy, retired: activity.accesses.find(item => item.id === id)?.retired }
                : copy
            ),
            contents: game.contents.map(content =>
              content.id === id && kind === "content"
                ? { ...content, retired: activity.contents.find(item => item.id === id)?.retired }
                : content
            ),
          }
    ),
    queue: data.queue.map(item =>
      item.gameId === activityId && kind === "copy" && retired && item.preferredCopyId === id
        ? {
            ...item,
            preferredCopyId: null,
            preferredDeviceId: undefined,
            preferredDevice: "",
            deviceFixed: undefined,
          }
        : item
    ),
    meta: { ...data.meta, updatedAt: new Date().toISOString() },
  };
}
