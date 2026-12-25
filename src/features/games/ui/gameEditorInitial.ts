import type { Activity, ActivityContent, QuestData } from "../../../shared/kernel/quest";
import { nextGeneratedId } from "../../../shared/kernel/questSelectors";
import { createBlankCopy, createGameDraft } from "./gameEditorDraft";
import type { GameEditorTab } from "./gameEditorControllerTypes";
import type { GameEditorStart } from "./gameEditorTypes";

interface InitialEditor {
  draft: Activity;
  tab: GameEditorTab;
  copyId?: string;
  contentId?: string;
  copySnapshot?: Pick<Activity, "copies" | "playthroughs">;
  contentSnapshot?: ActivityContent[];
}

export function initialGameEditor(
  data: QuestData,
  game: Activity | null,
  start?: GameEditorStart
): InitialEditor {
  const draft = createGameDraft(data, game);
  if (start?.tab === "copies" && start.add) {
    const copy = createBlankCopy(
      data,
      nextGeneratedId(
        "C",
        data.games.flatMap(item => item.copies.map(copy => copy.id))
      )
    );
    return {
      draft: { ...draft, copies: [copy, ...draft.copies] },
      tab: "copies",
      copyId: copy.id,
      copySnapshot: { copies: draft.copies, playthroughs: draft.playthroughs },
    };
  }
  if (start?.tab === "contents" && start.add) {
    const content: ActivityContent = {
      id: nextGeneratedId(
        "CT",
        data.games.flatMap(item => item.contents.map(content => content.id))
      ),
      title: "",
      type: "custom",
      status: "not-started",
      notes: "",
    };
    return {
      draft: { ...draft, contents: [content, ...draft.contents] },
      tab: "contents",
      contentId: content.id,
      contentSnapshot: draft.contents,
    };
  }
  return { draft, tab: start?.tab ?? "general" };
}
