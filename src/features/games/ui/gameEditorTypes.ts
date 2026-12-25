import type { QuestData, Activity, AppPreferences } from "../../../shared/kernel/quest";

import type { CreateCatalogEntry, CreationTransaction } from "../../../shared/kernel/creationDraft";
import type { GameEditorTab } from "./gameEditorControllerTypes";

export type GameEditorStart = { tab: GameEditorTab; add?: boolean };
export interface GameEditorProps {
  game: Activity | null;
  data: QuestData;
  onClose: () => void;
  onPreferencesChange?: (patch: Partial<AppPreferences>, message: string) => void;
  start?: GameEditorStart;
  createCatalogEntry: CreateCatalogEntry;
  onSave: (transaction: CreationTransaction) => void;
}
