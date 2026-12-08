import type { QuestData } from "./quest";
export interface WorkspaceInfo {
  id: string;
  name: string;
  archived?: boolean;
}
export const DEFAULT_WORKSPACE: WorkspaceInfo = { id: "default", name: "Principal" };
export function emptyWorkspace(data: QuestData, name: string): QuestData {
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
