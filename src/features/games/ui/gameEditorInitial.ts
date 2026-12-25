import type { Activity, ActivityContent, Journey, QuestData } from "../../../shared/kernel/quest";
import { nextGeneratedId } from "../../../shared/kernel/questSelectors";
import { createPlaythroughDraft } from "../domain/playthroughDraft";
import { createBlankCopy, createGameDraft } from "./gameEditorDraft";
import type { GameEditorTab } from "./gameEditorControllerTypes";
import type { GameEditorMissionIntent, GameEditorStart } from "./gameEditorTypes";

interface InitialEditor {
  draft: Activity;
  tab: GameEditorTab;
  copyId?: string;
  contentId?: string;
  journeyId?: string;
  copySnapshot?: Pick<Activity, "copies" | "playthroughs">;
  contentSnapshot?: ActivityContent[];
  playthroughSnapshot?: Journey[];
}

export function initialGameEditor(
  data: QuestData,
  game: Activity | null,
  start?: GameEditorStart,
  missionIntent?: GameEditorMissionIntent
): InitialEditor {
  const draft = createGameDraft(data, game);
  if (missionIntent?.kind === "copy" || (start?.tab === "copies" && start.add)) {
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
  if (missionIntent?.kind === "playthrough") {
    const playthrough = createPlaythroughDraft(data, draft, {
      id: nextGeneratedId(
        "P",
        data.games.flatMap(item => item.playthroughs.map(play => play.id))
      ),
      preferredCopyId: missionIntent.mission.copyId,
      contentId: missionIntent.mission.contentId,
      startedAt: missionIntent.mission.startedAt,
    });
    return {
      draft: playthrough ? { ...draft, playthroughs: [playthrough, ...draft.playthroughs] } : draft,
      tab: "playthroughs",
      journeyId: playthrough?.id,
      playthroughSnapshot: draft.playthroughs,
    };
  }
  return { draft, tab: start?.tab ?? "general" };
}
