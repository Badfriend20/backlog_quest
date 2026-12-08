import type { QuestData } from "../../../shared/kernel/quest";
import type { WorkspaceInfo } from "../../../shared/kernel/workspaces";

export interface BacklogStorage {
  load(fallback: QuestData): QuestData;
  save(data: QuestData): void;
  replace?(data: QuestData): void;
  exportRecovery?(): void;
  readRecovery?(): QuestData;
  workspaces?(): WorkspaceInfo[];
  activeWorkspace?(): string;
  createWorkspace?(name: string, source: QuestData): void;
  switchWorkspace?(id: string, current: QuestData): void;
  renameWorkspace?(id: string, name: string): void;
  duplicateWorkspace?(id: string, name: string, current: QuestData): void;
  setWorkspaceArchived?(id: string, archived: boolean): void;
  emptyWorkspace?(id: string): void;
  deleteWorkspace?(id: string): void;
  exportWorkspaces?(current: QuestData): void;
  exportStoredWorkspaces?(): void;
  importWorkspaces?(text: string): number;
  clear(): void;
  loadDemoSnapshot(): QuestData | null;
  saveDemoSnapshot(data: QuestData): void;
  clearDemoSnapshot(): void;
  parse(text: string): QuestData;
  export(data: QuestData): void;
}
