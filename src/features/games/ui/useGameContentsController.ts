import { useState } from "react";
import type { ActivityContent } from "../../../shared/kernel/quest";
import { nextGeneratedId } from "../../../shared/kernel/questSelectors";
import type { QuestData } from "../../../shared/kernel/quest";
import type { GameDraftController } from "./gameEditorControllerTypes";

export function useGameContentsController({
  draft,
  setDraft,
  data,
  setTab,
  initialEditingContentId,
  initialSnapshot,
  onDirectSave,
}: GameDraftController & {
  data: QuestData;
  initialEditingContentId?: string;
  initialSnapshot?: ActivityContent[];
  onDirectSave?: (activity: GameDraftController["draft"]) => boolean;
}) {
  const [editingContentId, setEditingContentId] = useState<string | null>(
    initialEditingContentId ?? null
  );
  const [contentEditSnapshot, setContentEditSnapshot] = useState<ActivityContent[] | undefined>(
    initialSnapshot
  );

  function addContent() {
    setContentEditSnapshot(structuredClone(draft.contents));
    const content: ActivityContent = {
      id: nextGeneratedId("CT", [
        ...data.games.flatMap(item => item.contents.map(candidate => candidate.id)),
        ...draft.contents.map(candidate => candidate.id),
      ]),
      title: "",
      type: "custom",
      status: "not-started",
      notes: "",
    };
    setDraft(current => ({ ...current, contents: [content, ...current.contents] }));
    setEditingContentId(content.id);
    setTab("contents");
  }

  function duplicateContent(contentId: string) {
    const source = draft.contents.find(item => item.id === contentId);
    if (!source) return;
    setContentEditSnapshot(structuredClone(draft.contents));
    const id = nextGeneratedId("CT", [
      ...data.games.flatMap(game => game.contents.map(item => item.id)),
      ...draft.contents.map(item => item.id),
    ]);
    setDraft(current => ({
      ...current,
      contents: [
        ...current.contents,
        { ...source, id, title: source.title + " (copia)", status: "not-started" },
      ],
    }));
    setEditingContentId(id);
  }
  function updateContent(contentId: string, patch: Partial<ActivityContent>) {
    setDraft(current => ({
      ...current,
      contents: current.contents.map(content =>
        content.id === contentId ? { ...content, ...patch } : content
      ),
    }));
  }

  function beginContentEdit(contentId: string) {
    setContentEditSnapshot(structuredClone(draft.contents));
    setEditingContentId(contentId);
  }

  function saveContentEdit() {
    const content = draft.contents.find(item => item.id === editingContentId);
    if (!content?.title.trim()) return;
    const contents = draft.contents.map(item =>
      item.id === content.id ? { ...item, title: item.title.trim() } : item
    );
    if (onDirectSave && !onDirectSave({ ...draft, contents })) return;
    setDraft(current => ({ ...current, contents }));
    setContentEditSnapshot(undefined);
    setEditingContentId(null);
  }

  function discardContentEdit() {
    if (contentEditSnapshot) {
      setDraft(current => ({ ...current, contents: structuredClone(contentEditSnapshot) }));
    }
    setContentEditSnapshot(undefined);
    setEditingContentId(null);
  }

  function removeContent(contentId: string) {
    setDraft(current => ({
      ...current,
      contents: current.contents.filter(content => content.id !== contentId),
      playthroughs: current.playthroughs.map(playthrough =>
        playthrough.contentId === contentId
          ? {
              ...playthrough,
              contentId: undefined,
              contentTitle:
                playthrough.contentTitle ??
                current.contents.find(content => content.id === contentId)?.title,
              contentType:
                playthrough.contentType ??
                current.contents.find(content => content.id === contentId)?.type,
            }
          : playthrough
      ),
    }));
    setContentEditSnapshot(undefined);
    setEditingContentId(current => (current === contentId ? null : current));
  }

  function moveContent(contentId: string, direction: -1 | 1) {
    const index = draft.contents.findIndex(content => content.id === contentId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= draft.contents.length) return;
    const contents = [...draft.contents];
    [contents[index], contents[target]] = [contents[target], contents[index]];
    setDraft(current => ({ ...current, contents }));
  }

  return {
    editingContentId,
    addContent,
    duplicateContent,
    updateContent,
    beginContentEdit,
    saveContentEdit,
    discardContentEdit,
    removeContent,
    moveContent,
  };
}
