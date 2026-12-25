import type { QuestData, Activity, Mission, AppPreferences } from "../../../shared/kernel/quest";

import type { CreateCatalogEntry, CreationTransaction } from "../../../shared/kernel/creationDraft";
import type { GameEditorTab } from "./gameEditorControllerTypes";

export type GameEditorStart = { tab: GameEditorTab; add?: boolean };
export interface GameEditorMissionIntent {
  kind: "copy" | "playthrough";
  mission: Mission;
}

export interface SavedMissionRelation {
  kind: GameEditorMissionIntent["kind"];
  id: string;
}

export interface GameEditorProps {
  game: Activity | null;
  data: QuestData;
  missionIntent?: GameEditorMissionIntent;
  onClose: () => void;
  onPreferencesChange?: (patch: Partial<AppPreferences>, message: string) => void;
  start?: GameEditorStart;
  createCatalogEntry: CreateCatalogEntry;
  onSave: (transaction: CreationTransaction) => void;
  onResolveMissionRelation: (
    transaction: CreationTransaction,
    missionId: string,
    relation: SavedMissionRelation
  ) => void;
}
