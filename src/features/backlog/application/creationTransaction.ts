import type { Activity, ActivityVariant, QuestData } from "../../../shared/kernel/quest";
import {
  type CreationCatalog,
  type CreationTransaction,
  readCreationCatalog,
  withCreationCatalog,
} from "../../../shared/kernel/creationDraft";
import {
  copyDeviceIds,
  deviceLabel,
  normalizeOwnershipDisplayRules,
} from "../../../shared/kernel/questSelectors";
import { validCover } from "../../../shared/kernel/activityTools";
import { addAccess, addContent, createActivity } from "../domain/model/catalog";
import { ensureNewId, getActivity, requireRule } from "../domain/model/rules";
import { catalogModel, validateCatalogDraft } from "./creationCatalog";
import {
  appendGame,
  removeCopy,
  removeGameContent,
  removePlaythrough,
  replaceGame,
} from "./backlogMutations";

const same = (first: unknown, second: unknown) => JSON.stringify(first) === JSON.stringify(second);
const closed = new Set(["Terminado", "Completado", "Abandonado"]);

function accessIdentity(copy: ActivityVariant) {
  return [copy.platformId, copy.library, copy.ownership, copy.deviceIds];
}

/** Remove staged options that no retained access uses; never prune existing catalog entries. */
function usedCatalog(
  original: CreationCatalog,
  staged: CreationCatalog,
  activity: Activity
): CreationCatalog {
  const channelIds = new Set(activity.copies.map(copy => copy.platformId));
  const resourceIds = new Set(activity.copies.flatMap(copy => copy.deviceIds ?? []));
  const methodNames = new Set(activity.copies.map(copy => copy.ownership));
  const channels = staged.channels
    .filter(
      channel =>
        channelIds.has(channel.id) || original.channels.some(item => item.id === channel.id)
    )
    .map(channel => {
      const previous = original.channels.find(item => item.id === channel.id);
      if (!previous || !channel.compatibleResourceIds) return channel;
      // A compatibility addition is retained only when this specific channel/resource pair is used.
      const used = new Set(
        activity.copies
          .filter(copy => copy.platformId === channel.id)
          .flatMap(copy => copy.deviceIds ?? [])
      );
      return {
        ...channel,
        compatibleResourceIds: channel.compatibleResourceIds.filter(
          id => previous.compatibleResourceIds?.includes(id) || used.has(id)
        ),
      };
    });
  return {
    channels,
    resources: staged.resources.filter(
      resource =>
        resourceIds.has(resource.id) || original.resources.some(item => item.id === resource.id)
    ),
    accessMethods: staged.accessMethods.filter(
      method => methodNames.has(method) || original.accessMethods.includes(method)
    ),
  };
}

function protectLiveLinks(data: QuestData, original: Activity, copy: ActivityVariant) {
  const previous = original.copies.find(item => item.id === copy.id);
  if (!previous || same(accessIdentity(previous), accessIdentity(copy))) return;
  const resources = new Set(copyDeviceIds(data, copy));
  const activeJourneys = original.playthroughs.filter(
    play => play.copyId === copy.id && !closed.has(play.status)
  );
  const openMissions = data.missions.filter(
    mission =>
      mission.gameId === original.id &&
      mission.copyId === copy.id &&
      !["finished", "abandoned"].includes(mission.status)
  );
  requireRule(
    (!activeJourneys.length && !openMissions.length) ||
      (copy.platformId === previous.platformId &&
        activeJourneys.every(play => !play.deviceId || resources.has(play.deviceId)) &&
        openMissions.every(
          mission => !mission.activeDeviceId || resources.has(mission.activeDeviceId)
        )),
    "in-use",
    "Este acceso está vinculado a un recorrido o misión abierta. Conserva el canal y recurso utilizados hasta cambiar la ejecución."
  );
}

function resolveCanonicalActivity(
  data: QuestData,
  original: Activity | null,
  activity: Activity,
  catalog: CreationCatalog
) {
  let model = createActivity(catalogModel(catalog), {
    id: activity.id,
    title: activity.title,
    kind: activity.type,
    notes: activity.notes,
    cover: activity.cover,
    private: activity.private,
  });
  const existingAccessIds = data.games
    .filter(game => game.id !== activity.id)
    .flatMap(game => game.copies);
  const seenAccesses: ActivityVariant[] = [];
  for (const copy of activity.copies) {
    ensureNewId([...existingAccessIds, ...seenAccesses], copy.id);
    seenAccesses.push(copy);
    const previous = original?.copies.find(item => item.id === copy.id);
    if (previous && same(accessIdentity(previous), accessIdentity(copy))) continue;
    if (original) protectLiveLinks(data, original, copy);
    model = addAccess(model, activity.id, {
      id: copy.id,
      channelId: copy.platformId,
      accessMethodId: copy.ownership || undefined,
      allowedResourceIds: copy.deviceIds,
      notes: copy.notes,
    });
  }
  for (const content of activity.contents) {
    const kind = { campaign: "main", dlc: "extra", replay: "custom", custom: "custom" } as const;
    model = addContent(model, activity.id, {
      id: content.id,
      title: content.title,
      kind: kind[content.type],
      notes: content.notes,
    });
  }
  const resolved = getActivity(model, activity.id);
  return {
    ...activity,
    title: resolved.title,
    contents: activity.contents.map(content => ({
      ...content,
      title: resolved.contents.find(item => item.id === content.id)!.title,
    })),
    copies: activity.copies.map(copy => {
      const access = resolved.accesses.find(item => item.id === copy.id);
      if (!access) return copy; // Unchanged historical relationship is not reinterpreted.
      const ids = access.allowedResourceIds ?? [];
      return {
        ...copy,
        id: access.id,
        library: catalog.channels.find(channel => channel.id === access.channelId)?.name ?? "",
        platformId: access.channelId,
        ownership: access.accessMethodId ?? "",
        deviceIds: ids,
        device: deviceLabel(data, ids),
      };
    }),
  };
}

function protectRemovals(data: QuestData, original: Activity, activity: Activity) {
  const removedCopies = new Set(
    original.copies
      .filter(copy => !activity.copies.some(item => item.id === copy.id))
      .map(copy => copy.id)
  );
  const removedContents = new Set(
    original.contents
      .filter(content => !activity.contents.some(item => item.id === content.id))
      .map(content => content.id)
  );
  const missions = data.missions.filter(mission => mission.gameId === activity.id);
  const linked = [...original.playthroughs, ...missions].some(
    record =>
      (record.copyId && removedCopies.has(record.copyId)) ||
      (record.contentId && removedContents.has(record.contentId))
  );
  requireRule(
    !linked,
    "in-use",
    "No elimines una relación con historial o misiones. Conserva el vínculo hasta poder retirarlo sin perder información."
  );
  requireRule(
    !missions.some(
      mission =>
        !["finished", "abandoned"].includes(mission.status) &&
        original.playthroughs.some(play => play.id === mission.playthroughId) &&
        !activity.playthroughs.some(play => play.id === mission.playthroughId)
    ),
    "in-use",
    "No se puede eliminar un recorrido de una misión abierta."
  );
}

function applyRemovals(data: QuestData, original: Activity, activity: Activity) {
  for (const play of original.playthroughs.filter(item => item.execution)) {
    requireRule(
      same(
        play,
        activity.playthroughs.find(item => item.id === play.id)
      ),
      "in-use",
      "Gestiona los recorridos desde el detalle de la actividad."
    );
  }
  protectRemovals(data, original, activity);
  let next = data;
  for (const copy of original.copies)
    if (!activity.copies.some(item => item.id === copy.id))
      next = removeCopy(next, activity.id, copy.id);
  for (const content of original.contents)
    if (!activity.contents.some(item => item.id === content.id))
      next = removeGameContent(next, activity.id, content.id);
  for (const play of original.playthroughs)
    if (!activity.playthroughs.some(item => item.id === play.id))
      next = removePlaythrough(next, activity.id, play.id);
  return next;
}

/** One logical transaction. Never writes a second model beside the current runtime document. */
export function applyCreationTransaction(
  current: QuestData,
  transaction: CreationTransaction
): QuestData {
  const { originalActivity, originalCatalog, catalog } = transaction;
  const candidate = {
    ...transaction.activity,
    title: transaction.activity.title.trim(),
    contents: transaction.activity.contents.map(content => ({
      ...content,
      title: content.title.trim(),
    })),
    tags: [...new Set(transaction.activity.tags.map(tag => tag.trim()).filter(Boolean))],
  };
  const stored = current.games.find(game => game.id === candidate.id) ?? null;
  requireRule(
    same(stored, originalActivity),
    "conflict",
    "La actividad cambió mientras la editabas. Vuelve a abrirla."
  );
  requireRule(
    same(readCreationCatalog(current), originalCatalog),
    "conflict",
    "Los catálogos cambiaron. Vuelve a abrir el editor."
  );
  requireRule(
    !candidate.cover || validCover(candidate.cover),
    "invalid",
    "La portada no tiene una URL válida."
  );
  const retained = usedCatalog(originalCatalog, catalog, candidate);
  validateCatalogDraft(originalCatalog, retained);
  const withCatalog = withCreationCatalog(current, retained);
  const activity = resolveCanonicalActivity(withCatalog, originalActivity, candidate, retained);
  const prepared = {
    ...withCatalog,
    preferences: {
      ...current.preferences,
      ownershipDisplayRules: normalizeOwnershipDisplayRules(
        retained.accessMethods,
        current.preferences.ownershipDisplayRules
      ),
    },
  };
  const working = stored ? applyRemovals(prepared, stored, activity) : prepared;
  const updated = stored ? replaceGame(working, activity) : appendGame(working, activity);
  requireRule(
    updated !== working,
    "invalid",
    "Revisa los datos y las dependencias de la actividad."
  );
  return preserveQueuePreference(current, updated, activity);
}

/** Creating a copy is not a choice of queue preference. Keep unrelated existing facts intact. */
function preserveQueuePreference(
  current: QuestData,
  updated: QuestData,
  activity: Activity
): QuestData {
  const previous = current.queue.find(entry => entry.gameId === activity.id);
  const copy = activity.copies.find(item => item.id === previous?.preferredCopyId);
  const oldCopy = current.games
    .find(game => game.id === activity.id)
    ?.copies.find(item => item.id === previous?.preferredCopyId);
  const clearCopy = Boolean(previous?.preferredCopyId && !copy);
  const removedDevice =
    copy &&
    oldCopy &&
    previous?.preferredDeviceId &&
    copyDeviceIds(current, oldCopy).includes(previous.preferredDeviceId) &&
    !copyDeviceIds(updated, copy).includes(previous.preferredDeviceId);
  const clearDevice = clearCopy || Boolean(removedDevice);
  return {
    ...updated,
    queue: updated.queue.map(entry =>
      entry.gameId !== activity.id
        ? entry
        : {
            ...entry,
            preferredCopyId: clearCopy ? null : (previous?.preferredCopyId ?? null),
            preferredDevice: clearDevice ? "" : (previous?.preferredDevice ?? ""),
            preferredDeviceId: clearDevice ? undefined : previous?.preferredDeviceId,
            deviceFixed: clearDevice ? undefined : previous?.deviceFixed,
          }
    ),
  };
}
