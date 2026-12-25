import type { Activity, Channel, QuestData, Resource } from "./quest";

/** Temporary editor boundary: no catalog change is published until the parent is saved. */
export interface CreationCatalog {
  channels: Channel[];
  resources: Resource[];
  accessMethods: string[];
}

export interface CreationTransaction {
  activity: Activity;
  originalActivity: Activity | null;
  catalog: CreationCatalog;
  originalCatalog: CreationCatalog;
}

export type CatalogKind = "channel" | "resource" | "accessMethod";
export type CreateCatalogEntry = (
  catalog: CreationCatalog,
  kind: CatalogKind,
  name: string,
  channelId?: string
) => { catalog: CreationCatalog; id: string; name: string };

export function readCreationCatalog(data: QuestData): CreationCatalog {
  return {
    channels: data.catalogs.platforms,
    resources: data.platforms,
    accessMethods: data.catalogs.ownership,
  };
}

export function withCreationCatalog(data: QuestData, draft: CreationCatalog): QuestData {
  return {
    ...data,
    platforms: draft.resources,
    catalogs: { ...data.catalogs, platforms: draft.channels, ownership: draft.accessMethods },
  };
}
