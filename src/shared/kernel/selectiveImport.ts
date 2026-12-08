import type { QuestData } from "./quest";
import { normalize } from "./questSelectors";

/** Imports only non-conflicting activities and their catalog references, never active missions. */
export function mergeSelectedActivities(current: QuestData, incoming: QuestData, ids: string[]): QuestData {
  const selected = incoming.games.filter(game => ids.includes(game.id));
  if (!selected.length) throw new Error("Selecciona al menos una actividad.");
  const existingGames = new Map(current.games.map(game => [game.id, game]));
  const selectedIds = new Set(selected.map(game => game.id));
  const copies = new Set(current.games.flatMap(game => game.copies.map(copy => copy.id)));
  const plays = new Set(current.games.flatMap(game => game.playthroughs.map(play => play.id)));
  const resourceIds = new Set(selected.flatMap(game => [...game.copies.flatMap(copy => copy.deviceIds ?? []), ...game.playthroughs.flatMap(play => play.deviceId ? [play.deviceId] : [])]));
  const channelIds = new Set(selected.flatMap(game => game.copies.flatMap(copy => copy.platformId ? [copy.platformId] : [])));
  for (const game of selected) {
    if (existingGames.has(game.id)) throw new Error(`ID de actividad existente: ${game.title}.`);
    if (incoming.missions.some(mission => mission.gameId === game.id && mission.status === "active")) throw new Error(`Cierra o pausa la misión de ${game.title} antes de importar.`);
    for (const copy of game.copies) { if (copies.has(copy.id)) throw new Error(`ID de modalidad duplicado en ${game.title}.`); copies.add(copy.id); }
    for (const play of game.playthroughs) { if (plays.has(play.id)) throw new Error(`ID de recorrido duplicado en ${game.title}.`); plays.add(play.id); }
    for (const id of game.dependencies) {
      if (selectedIds.has(id)) continue;
      const existing = existingGames.get(id);
      const source = incoming.games.find(item => item.id === id);
      if (!existing || !source || normalize(existing.title) !== normalize(source.title)) throw new Error(`Falta una dependencia de ${game.title}.`);
    }
  }
  function mergeCatalog<T extends { id: string; name: string }>(target: T[], source: T[], required: Set<string>): T[] {
    const result = [...target];
    for (const id of required) {
      const item = source.find(entry => entry.id === id);
      if (!item) throw new Error(`Referencia no encontrada: ${id}.`);
      const existing = result.find(entry => entry.id === id);
      if (existing) {
        if (normalize(existing.name) !== normalize(item.name)) throw new Error(`Conflicto de catálogo: ${item.name}.`);
      } else {
        if (result.some(entry => normalize(entry.name) === normalize(item.name))) throw new Error(`Nombre de catálogo duplicado: ${item.name}.`);
        result.push(structuredClone(item));
      }
    }
    return result;
  }
  // Include explicitly compatible resources for newly imported channels.
  for (const channel of incoming.catalogs.platforms.filter(item => channelIds.has(item.id) && !current.catalogs.platforms.some(existing => existing.id === item.id))) {
    for (const id of channel.compatibleResourceIds ?? []) resourceIds.add(id);
  }
  const platforms = mergeCatalog(current.platforms, incoming.platforms, resourceIds);
  const channels = mergeCatalog(current.catalogs.platforms, incoming.catalogs.platforms, channelIds);
  const queue = selected.map((game, index) => {
    const original = incoming.queue.find(item => item.gameId === game.id);
    return { gameId: game.id, position: current.queue.length + index + 1, state: "queued" as const, preferredCopyId: game.copies[0]?.id ?? null, preferredDevice: game.copies[0]?.device ?? "Por confirmar", preferredDeviceId: game.copies[0]?.deviceIds?.[0], preferredSlotId: "flexible", replayIntent: "unknown" as const, availableFrom: game.availableFrom, pinned: false, pinnedPosition: null, deferredAt: null, reason: original?.reason ?? game.notes };
  });
  return { ...current, meta: { ...current.meta, updatedAt: new Date().toISOString() }, platforms, catalogs: { ...current.catalogs, platforms: channels, ownership: [...new Set([...current.catalogs.ownership, ...selected.flatMap(game => game.copies.map(copy => copy.ownership))])] }, games: [...current.games, ...structuredClone(selected)], queue: [...current.queue, ...queue] };
}
