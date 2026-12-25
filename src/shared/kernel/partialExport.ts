import type { Activity, AppPreferences, QuestData } from "./quest";
import { exportableSettings, validatePortableSettings } from "./portableSettings";
import { clearWorkspaceTracking } from "./workspaces";
import {
  SPACE_FORMAT,
  SPACE_VERSION,
  storeActivity,
  storeCatalogs,
  type StoredActivity,
  type StoredCatalogs,
  type SpaceDocument,
} from "./spaceRecords";

const FORMAT = "backlog-quest-partial";
type Header = { format: typeof FORMAT; version: 5 };
type CatalogPayload = { catalogs: StoredCatalogs };
export type ActivityBundle = Header &
  CatalogPayload & { kind: "activities"; activities: StoredActivity[] };
export type CatalogBundle = Header & CatalogPayload & { kind: "catalogs" };
export type SettingsBundle = Header & { kind: "settings"; preferences: Partial<AppPreferences> };
export type PartialBundle = ActivityBundle | CatalogBundle | SettingsBundle;
export type PartialKind = PartialBundle["kind"];

function activityClosure(data: QuestData, id: string, includePrivate: boolean): Activity[] {
  const games = new Map(data.games.map(game => [game.id, game]));
  const selected = new Map<string, Activity>();
  const pending = [id];
  while (pending.length) {
    const next = pending.pop()!;
    if (selected.has(next)) continue;
    const game = games.get(next);
    if (!game) throw new Error("Falta una actividad o dependencia requerida.");
    if (game.private && !includePrivate)
      throw new Error("La selección incluye una dependencia privada. Autoriza su inclusión.");
    selected.set(next, game);
    pending.push(...game.dependencies);
  }
  return [...selected.values()];
}

function activityCatalogs(data: QuestData, games: Activity[]): CatalogPayload {
  const copies = games.flatMap(game => game.copies);
  const journeys = games.flatMap(game => game.playthroughs);
  const channelIds = new Set(copies.map(copy => copy.platformId));
  const channels = data.catalogs.platforms.filter(channel => channelIds.has(channel.id));
  const resourceIds = new Set([
    ...copies.flatMap(copy => copy.deviceIds ?? []),
    ...journeys.flatMap(play =>
      [
        play.execution?.context.resourceId,
        ...(play.execution?.previousContexts.map(item => item.context.resourceId) ?? []),
      ].filter((id): id is string => Boolean(id))
    ),
    ...channels.flatMap(channel => channel.compatibleResourceIds ?? []),
  ]);
  const platforms = data.platforms
    .filter(resource => resourceIds.has(resource.id))
    .map(resource => ({ ...resource, notes: "" }));
  const statuses = new Set([
    ...games.map(game => game.status),
    ...copies.map(copy => copy.status),
    ...journeys.map(play => play.status),
  ]);
  const priorities = new Set([
    ...games.map(game => game.priority),
    ...copies.map(copy => copy.priority),
    ...platforms.map(resource => resource.priority),
  ]);
  return {
    catalogs: {
      channels,
      resources: platforms,
      statuses: data.catalogs.statuses.filter(item => statuses.has(item.label)),
      priorities: data.catalogs.priorities.filter(item => priorities.has(item.label)),
      accessMethods: [...new Set(copies.map(copy => copy.ownership).filter(Boolean))],
      resourceKinds: [...new Set(platforms.map(resource => resource.kind))],
      queueStates: [],
    },
  };
}

/** A partial bundle does not contain the agenda/mission of an open managed execution. */
export function hasOpenExecution(game: Activity) {
  return game.playthroughs.some(
    play => play.execution && !["finished", "completed", "abandoned"].includes(play.execution.state)
  );
}

export function exportPartial(
  data: QuestData,
  kind: PartialKind,
  id = "",
  includePrivate = false
): PartialBundle {
  const header = { format: FORMAT, version: 5 } as const;
  if (kind === "settings")
    return { ...header, kind, preferences: exportableSettings(data.preferences) };
  if (kind === "catalogs")
    return structuredClone({ ...header, kind, catalogs: storeCatalogs(data) });
  const games = activityClosure(data, id, includePrivate);
  if (games.some(hasOpenExecution))
    throw new Error(
      "La selección tiene una ejecución abierta. Exporta el espacio completo para conservarla."
    );
  return structuredClone({
    ...header,
    kind,
    activities: games.map(storeActivity),
    ...activityCatalogs(data, games),
  });
}

function hasCatalogs(value: CatalogPayload) {
  const catalogs = value.catalogs;
  return (
    catalogs &&
    [
      catalogs.channels,
      catalogs.resources,
      catalogs.statuses,
      catalogs.priorities,
      catalogs.accessMethods,
      catalogs.resourceKinds,
      catalogs.queueStates,
    ].every(Array.isArray)
  );
}

export function parsePartial(text: string): PartialBundle {
  const value = JSON.parse(text) as PartialBundle;
  if (!value || value.format !== FORMAT || value.version !== 5)
    throw new Error("Formato de exportación parcial no compatible.");
  if (value.kind === "settings")
    return { ...value, preferences: validatePortableSettings(value.preferences) };
  if (value.kind === "catalogs" && hasCatalogs(value)) return value;
  if (
    value.kind === "activities" &&
    hasCatalogs(value) &&
    Array.isArray(value.activities) &&
    value.activities.length
  )
    return value;
  throw new Error("Contenido de exportación parcial inválido.");
}

export function partialImportDocument(
  current: QuestData,
  bundle: ActivityBundle | CatalogBundle
): SpaceDocument {
  const candidate = clearWorkspaceTracking(current, "Exportación parcial");
  const activities = bundle.kind === "activities" ? bundle.activities : [];
  if (
    activities.some(activity =>
      activity.journeys.some(
        journey => !["finished", "completed", "abandoned"].includes(journey.state)
      )
    )
  )
    throw new Error("El archivo parcial contiene recorridos abiertos.");
  return {
    format: SPACE_FORMAT,
    schemaVersion: SPACE_VERSION,
    meta: candidate.meta,
    settings: candidate.preferences,
    catalogs: bundle.catalogs,
    activities,
    queue: activities.map((activity, index) => ({
      activityId: activity.id,
      preferredAccessId: null,
      preferredSlotId: "flexible",
      state: "queued",
      position: index + 1,
      replayIntent: "unknown",
      availableFrom: activity.availableFrom,
      pinned: false,
      pinnedPosition: null,
      deferredAt: null,
      reason: "",
    })),
    events: [],
  };
}

export function downloadPartial(bundle: PartialBundle) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json;charset=utf-8" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `backlog-quest-${bundle.kind}-parcial.json`;
  link.click();
  URL.revokeObjectURL(url);
}
