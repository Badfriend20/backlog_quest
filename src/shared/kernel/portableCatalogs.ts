import type { QuestData } from "./quest";
import { normalize } from "./questSelectors";

type NamedItem = { id: string };
export function mergeNamedItems<T extends NamedItem>(
  current: T[],
  incoming: T[],
  name: (item: T) => string
): T[] {
  const result = [...current];
  for (const item of incoming) {
    if (!item.id || !name(item).trim()) throw new Error("Entrada de catálogo inválida.");
    const same = result.find(entry => entry.id === item.id);
    const sameName = result.find(entry => normalize(name(entry)) === normalize(name(item)));
    if (same && normalize(name(same)) !== normalize(name(item)))
      throw new Error("Conflicto de identificador de catálogo: " + name(item));
    if (sameName && sameName.id !== item.id)
      throw new Error("Conflicto de nombre de catálogo: " + name(item));
    if (!same) result.push(structuredClone(item));
  }
  return result;
}

export function mergePortableCatalogs(current: QuestData, incoming: QuestData): QuestData {
  const platforms = mergeNamedItems(current.platforms, incoming.platforms, item => item.name);
  const channels = mergeNamedItems(
    current.catalogs.platforms,
    incoming.catalogs.platforms,
    item => item.name
  );
  const resources = new Set(platforms.map(item => item.id));
  if (channels.some(channel => channel.compatibleResourceIds?.some(id => !resources.has(id))))
    throw new Error("El catálogo contiene una referencia a un recurso inexistente.");
  return {
    ...current,
    platforms,
    catalogs: {
      ...current.catalogs,
      platforms: channels,
      statuses: mergeNamedItems(
        current.catalogs.statuses,
        incoming.catalogs.statuses,
        item => item.label
      ),
      priorities: mergeNamedItems(
        current.catalogs.priorities,
        incoming.catalogs.priorities,
        item => item.label
      ),
      ownership: [...new Set([...current.catalogs.ownership, ...incoming.catalogs.ownership])],
      deviceKinds: [
        ...new Set([...current.catalogs.deviceKinds, ...incoming.catalogs.deviceKinds]),
      ],
    },
    meta: { ...current.meta, updatedAt: new Date().toISOString() },
  };
}
