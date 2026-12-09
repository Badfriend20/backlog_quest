import type { SmartCollection, SmartCollectionFilters } from "./quest";
export function defaultCollectionFilters(showPrivate = false): SmartCollectionFilters {
  return {
    query: "",
    status: "Todos",
    priority: "Todas",
    device: "Todos",
    channel: "Todos",
    favoriteOnly: false,
    showArchived: false,
    showPrivate,
    tag: "",
    content: "",
    order: "unfinished-title",
  };
}
export function normalizeCollectionFilters(value: unknown): SmartCollectionFilters {
  const result = defaultCollectionFilters();
  if (!value || typeof value !== "object") return result;
  const raw = value as Partial<SmartCollectionFilters>;
  for (const key of ["query", "status", "priority", "device", "channel", "tag", "content"] as const)
    if (typeof raw[key] === "string") result[key] = raw[key];
  for (const key of ["favoriteOnly", "showArchived", "showPrivate"] as const)
    if (typeof raw[key] === "boolean") result[key] = raw[key];
  if (raw.order && ["unfinished-title", "title", "priority", "recent"].includes(raw.order))
    result.order = raw.order;
  return result;
}
export function normalizeSmartCollections(value: unknown): SmartCollection[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>(),
    names = new Set<string>();
  return value.flatMap(item => {
    if (
      !item ||
      typeof item.id !== "string" ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      ids.has(item.id) ||
      names.has(item.name.trim().toLocaleLowerCase())
    )
      return [];
    const name = item.name.trim().slice(0, 80);
    ids.add(item.id);
    names.add(name.toLocaleLowerCase());
    return [{ id: item.id, name, filters: normalizeCollectionFilters(item.filters) }];
  });
}
export function saveSmartCollection(
  items: SmartCollection[],
  name: string,
  filters: SmartCollectionFilters,
  id?: string
) {
  const trimmed = name.trim();
  if (
    !trimmed ||
    trimmed.length > 80 ||
    items.some(
      item => item.id !== id && item.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase()
    )
  )
    return null;
  const entry = { id: id ?? crypto.randomUUID(), name: trimmed, filters: { ...filters } };
  return id ? items.map(item => (item.id === id ? entry : item)) : [...items, entry];
}
