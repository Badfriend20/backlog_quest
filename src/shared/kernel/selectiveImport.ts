import type { Activity, QuestData } from "./quest";
import { normalize } from "./questSelectors";
import { mergeNamedItems } from "./portableCatalogs";
import { hasOpenExecution } from "./partialExport";

function assertUniqueIds(existing: Set<string>, ids: string[], title: string, kind: string) {
  for (const id of ids) {
    if (existing.has(id)) throw new Error(`ID de ${kind} duplicado en ${title}.`);
    existing.add(id);
  }
}

function validateSelection(current: QuestData, incoming: QuestData, selected: Activity[]) {
  const existing = new Map(current.games.map(game => [game.id, game]));
  const selectedIds = new Set(selected.map(game => game.id));
  const copies = new Set(current.games.flatMap(game => game.copies.map(copy => copy.id)));
  const plays = new Set(current.games.flatMap(game => game.playthroughs.map(play => play.id)));
  if (selectedIds.size !== selected.length)
    throw new Error("El respaldo contiene actividades duplicadas.");
  for (const game of selected) {
    if (hasOpenExecution(game))
      throw new Error("La actividad contiene una ejecución abierta. Importa el espacio completo.");
    if (existing.has(game.id)) throw new Error(`ID de actividad existente: ${game.title}.`);
    if (
      incoming.missions.some(mission => mission.gameId === game.id && mission.status === "active")
    )
      throw new Error(`Cierra o pausa la misión de ${game.title} antes de importar.`);
    assertUniqueIds(
      copies,
      game.copies.map(copy => copy.id),
      game.title,
      "modalidad"
    );
    assertUniqueIds(
      plays,
      game.playthroughs.map(play => play.id),
      game.title,
      "recorrido"
    );
    const missing = game.dependencies.some(id => {
      if (selectedIds.has(id)) return false;
      const target = existing.get(id);
      const source = incoming.games.find(item => item.id === id);
      return !target || !source || normalize(target.title) !== normalize(source.title);
    });
    if (missing) throw new Error(`Falta una dependencia de ${game.title}.`);
  }
}

function mergeCatalog<T extends { id: string; name: string }>(
  target: T[],
  source: T[],
  required: Set<string>
): T[] {
  const result = [...target];
  for (const id of required) {
    const item = source.find(entry => entry.id === id);
    if (!item) throw new Error(`Referencia no encontrada: ${id}.`);
    const existing = result.find(entry => entry.id === id);
    if (existing) {
      if (normalize(existing.name) !== normalize(item.name))
        throw new Error(`Conflicto de catálogo: ${item.name}.`);
      continue;
    }
    if (result.some(entry => normalize(entry.name) === normalize(item.name)))
      throw new Error(`Nombre de catálogo duplicado: ${item.name}.`);
    result.push(structuredClone(item));
  }
  return result;
}

function collectReferences(current: QuestData, incoming: QuestData, selected: Activity[]) {
  const resourceIds = new Set(
    selected.flatMap(game => [
      ...game.copies.flatMap(copy => copy.deviceIds ?? []),
      ...game.playthroughs.flatMap(play =>
        [
          play.deviceId,
          ...(play.execution?.previousContexts.map(item => item.context.resourceId) ?? []),
        ].filter((id): id is string => typeof id === "string" && Boolean(id))
      ),
    ])
  );
  const channelIds = new Set(
    selected.flatMap(game =>
      game.copies.flatMap(copy => (copy.platformId ? [copy.platformId] : []))
    )
  );
  for (const channel of incoming.catalogs.platforms.filter(
    item =>
      channelIds.has(item.id) &&
      !current.catalogs.platforms.some(existing => existing.id === item.id)
  )) {
    for (const id of channel.compatibleResourceIds ?? []) resourceIds.add(id);
  }
  return { resourceIds, channelIds };
}

/** Imports only non-conflicting activities and their catalog references, never active missions. */
export function mergeSelectedActivities(
  current: QuestData,
  incoming: QuestData,
  ids: string[]
): QuestData {
  const selected = incoming.games.filter(game => ids.includes(game.id));
  if (!selected.length) throw new Error("Selecciona al menos una actividad.");
  validateSelection(current, incoming, selected);
  const { resourceIds, channelIds } = collectReferences(current, incoming, selected);
  const platforms = mergeCatalog(current.platforms, incoming.platforms, resourceIds);
  const channels = mergeCatalog(
    current.catalogs.platforms,
    incoming.catalogs.platforms,
    channelIds
  );
  const statuses = new Set(
    selected.flatMap(game => [
      game.status,
      ...game.copies.map(copy => copy.status),
      ...game.playthroughs.map(play => play.status),
    ])
  );
  const priorities = new Set(
    selected.flatMap(game => [game.priority, ...game.copies.map(copy => copy.priority)])
  );
  const queue = selected.map((game, index) => {
    const original = incoming.queue.find(item => item.gameId === game.id);
    const blocked = game.dependencies.some(
      id =>
        ![...current.games, ...selected].some(
          item => item.id === id && ["Terminado", "Completado"].includes(item.status)
        )
    );
    return {
      gameId: game.id,
      position: current.queue.length + index + 1,
      state: blocked ? ("blocked" as const) : ("queued" as const),
      preferredCopyId: game.copies[0]?.id ?? null,
      preferredDevice: game.copies[0]?.device ?? "Por confirmar",
      preferredDeviceId: game.copies[0]?.deviceIds?.[0],
      preferredSlotId: "flexible",
      replayIntent: "unknown" as const,
      availableFrom: game.availableFrom,
      pinned: false,
      pinnedPosition: null,
      deferredAt: null,
      reason: original?.reason ?? game.notes,
    };
  });
  return {
    ...current,
    meta: { ...current.meta, updatedAt: new Date().toISOString() },
    platforms,
    catalogs: {
      ...current.catalogs,
      platforms: channels,
      statuses: mergeNamedItems(
        current.catalogs.statuses,
        incoming.catalogs.statuses.filter(item => statuses.has(item.label)),
        item => item.label
      ),
      priorities: mergeNamedItems(
        current.catalogs.priorities,
        incoming.catalogs.priorities.filter(item => priorities.has(item.label)),
        item => item.label
      ),
      ownership: [
        ...new Set([
          ...current.catalogs.ownership,
          ...selected.flatMap(game => game.copies.map(copy => copy.ownership)),
        ]),
      ],
    },
    games: [...current.games, ...structuredClone(selected)],
    queue: [...current.queue, ...queue],
  };
}
