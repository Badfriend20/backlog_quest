import type { QuestData } from "./quest";
export interface WorkspaceInfo {
  id: string;
  name: string;
  archived?: boolean;
}
export const DEFAULT_WORKSPACE: WorkspaceInfo = { id: "default", name: "Principal" };
export function clearWorkspaceTracking(data: QuestData, name: string): QuestData {
  const date = new Date().toISOString();
  return {
    ...structuredClone(data),
    meta: { title: name, source: "Espacio local", createdAt: date, updatedAt: date, notes: "" },
    preferences: {
      ...structuredClone(data.preferences),
      activeView: "dashboard",
      periodGoals: undefined,
      rules: [],
      quickCopyPresets: [],
      quickCopyPresetsReady: false,
    },
    games: [],
    queue: [],
    missions: [],
    scheduleRules: [],
    scheduleOverrides: [],
    activityLog: [],
  };
}

export interface WorkspaceCatalogSelection {
  channelIds: string[];
  resourceIds: string[];
  accessMethods: string[];
}
export interface WorkspaceCreation {
  name: string;
  sourceId: string;
  profile: import("./quest").VocabularyProfileId;
  customVocabulary: Partial<import("./quest").VocabularyTerms>;
  catalogs: WorkspaceCatalogSelection;
  suggestedCatalogs: boolean;
  appearance: boolean;
  planning: boolean;
}
export interface WorkspaceSource {
  id: string;
  name: string;
  profile: import("./quest").VocabularyProfileId;
  customVocabulary: Partial<import("./quest").VocabularyTerms>;
  channels: Array<{ id: string; name: string }>;
  resources: Array<{ id: string; name: string }>;
  accessMethods: string[];
  activityCount: number;
  privateCount: number;
  journeyCount: number;
}
export const emptyCatalogSelection = (): WorkspaceCatalogSelection => ({
  channelIds: [],
  resourceIds: [],
  accessMethods: [],
});

export function describeWorkspace(info: WorkspaceInfo, data: QuestData): WorkspaceSource {
  return {
    id: info.id,
    name: info.name,
    profile: data.preferences.vocabularyProfile,
    customVocabulary: structuredClone(data.preferences.customVocabulary),
    channels: data.catalogs.platforms
      .filter(item => item.active)
      .map(({ id, name }) => ({ id, name })),
    resources: data.platforms.filter(item => item.active).map(({ id, name }) => ({ id, name })),
    accessMethods: [...data.catalogs.ownership],
    activityCount: data.games.length,
    privateCount: data.games.filter(game => game.private).length,
    journeyCount: data.games.reduce((total, game) => total + game.playthroughs.length, 0),
  };
}
