import type { RotationWeights, QueueFilters } from "./quest";
export const DEFAULT_ROTATION_WEIGHTS: RotationWeights = {
  priority: 1,
  manualOrder: 1,
  rotationDebt: 1,
  devicePriority: 1,
  activeDevicePenalty: 1,
  diversityAdjustment: 1,
};
export const ROTATION_FACTORS = Object.keys(DEFAULT_ROTATION_WEIGHTS) as (keyof RotationWeights)[];
export const ROTATION_LABELS: Record<keyof RotationWeights, string> = {
  priority: "Prioridad",
  manualOrder: "Orden manual",
  rotationDebt: "Deuda de rotación",
  devicePriority: "Prioridad del recurso",
  activeDevicePenalty: "Recurso ocupado (resta)",
  diversityAdjustment: "Diversidad (resta)",
};
export function normalizeRotationWeights(value?: Partial<RotationWeights>): RotationWeights {
  return Object.fromEntries(
    ROTATION_FACTORS.map(key => [
      key,
      typeof value?.[key] === "number" && Number.isFinite(value[key])
        ? Math.round(Math.max(0, Math.min(3, value[key])) * 100) / 100
        : 1,
    ])
  ) as unknown as RotationWeights;
}
export function defaultQueueFilters(showPrivate = false): QueueFilters {
  return {
    query: "",
    state: "",
    priority: "",
    channel: "",
    resource: "",
    tag: "",
    dependency: "all",
    availability: "all",
    showArchived: false,
    showPrivate,
  };
}
export function normalizeQueueFilters(
  value: Partial<QueueFilters> | undefined,
  showPrivate = false
): QueueFilters {
  const defaults = defaultQueueFilters(showPrivate);
  if (!value) return defaults;
  for (const key of [
    "query",
    "state",
    "priority",
    "channel",
    "resource",
    "tag",
    "dateFrom",
    "dateTo",
  ] as const) {
    if (typeof value[key] === "string" && value[key]) defaults[key] = value[key];
  }
  if (value.dependency === "ready" || value.dependency === "blocked")
    defaults.dependency = value.dependency;
  if (value.availability === "ready" || value.availability === "future")
    defaults.availability = value.availability;
  if (typeof value.showArchived === "boolean") defaults.showArchived = value.showArchived;
  if (typeof value.showPrivate === "boolean") defaults.showPrivate = value.showPrivate;
  return defaults;
}
export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
