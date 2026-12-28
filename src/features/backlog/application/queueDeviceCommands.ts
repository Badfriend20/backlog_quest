import type { QuestData, QueueItem } from "../../../shared/kernel/quest";
import type { QueueDeviceEdit, QueueDeviceSelection } from "../../../shared/kernel/queueDevices";
import {
  canAssignQueueDevice,
  compatibleQueueCopies,
  linkedQueueCopies,
} from "../../../shared/kernel/queueDevices";
import { copyDeviceIds, deviceLabel, deviceName } from "../../../shared/kernel/questSelectors";
import { requireRule } from "../domain/model/rules";

function applySelection(
  data: QuestData,
  gameId: string,
  selection: QueueDeviceSelection
): QuestData {
  const game = data.games.find(entry => entry.id === gameId);
  const item = data.queue.find(entry => entry.gameId === gameId);
  requireRule(game && item, "not-found", "La actividad ya no está en la lista.");
  let patch: Partial<QueueItem> = {
    deviceFixed: undefined,
    preferredCopyId: null,
    preferredDeviceId: undefined,
    preferredDevice: "",
  };
  let games = data.games;
  if (selection.mode === "assigned") {
    const { deviceId, copyId, link } = selection;
    if (copyId && link) {
      const copy = compatibleQueueCopies(data, game, deviceId).find(entry => entry.id === copyId);
      requireRule(copy, "incompatible", "La copia no es compatible con este dispositivo.");
      const deviceIds = [...new Set([...copyDeviceIds(data, copy), deviceId])];
      games = data.games.map(entry =>
        entry.id !== gameId
          ? entry
          : {
              ...entry,
              copies: entry.copies.map(access =>
                access.id === copyId
                  ? {
                      ...access,
                      deviceIds,
                      device: deviceLabel(data, deviceIds),
                    }
                  : access
              ),
            }
      );
    }
    const nextGame = games.find(entry => entry.id === gameId)!;
    requireRule(
      canAssignQueueDevice(data, nextGame, deviceId),
      "incompatible",
      "Vincula una copia compatible para asignar este dispositivo."
    );
    requireRule(
      !copyId || linkedQueueCopies(data, nextGame, deviceId).some(entry => entry.id === copyId),
      "incompatible",
      "La copia elegida no está vinculada a este dispositivo."
    );
    patch = {
      deviceFixed: true,
      preferredCopyId: copyId ?? null,
      preferredDeviceId: deviceId,
      preferredDevice: deviceName(data, deviceId),
    };
  }
  return {
    ...data,
    games,
    queue: data.queue.map(entry => (entry.gameId === gameId ? { ...entry, ...patch } : entry)),
  };
}

/** One transaction for the entire explicit selection; no journey, priority or manual-order edits. */
export function assignQueueDevices(data: QuestData, edits: QueueDeviceEdit[]): QuestData {
  if (!edits.length) return data;
  const next = edits.reduce(
    (current, edit) => applySelection(current, edit.gameId, edit.selection),
    data
  );
  return { ...next, meta: { ...next.meta, updatedAt: new Date().toISOString() } };
}
