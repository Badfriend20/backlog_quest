import { useState } from "react";
import type React from "react";
import type { Activity } from "../../../shared/kernel/quest";
import { readCreationCatalog, withCreationCatalog } from "../../../shared/kernel/creationDraft";
import type { GameEditorTab } from "./gameEditorControllerTypes";
import { initialGameEditor } from "./gameEditorInitial";
import type { GameEditorProps } from "./gameEditorTypes";
import { useGameContentsController } from "./useGameContentsController";
import { useGameCopiesController } from "./useGameCopiesController";

export function useGameEditor({
  game,
  data,
  start,
  onSave,
  createCatalogEntry,
}: Pick<GameEditorProps, "game" | "data" | "start" | "onSave" | "createCatalogEntry">) {
  const isNew = !game;
  const [originalActivity] = useState(() => structuredClone(game));
  const [originalCatalog] = useState(() => structuredClone(readCreationCatalog(data)));
  const [catalog, setCatalog] = useState(originalCatalog);
  const [initial] = useState(() => initialGameEditor(data, game, start));
  const [draft, setDraft] = useState<Activity>(initial.draft);
  const [tab, setTab] = useState<GameEditorTab>(initial.tab);
  const [error, setError] = useState("");
  const editorData = withCreationCatalog(data, catalog);
  const directAdd = Boolean(
    game && start?.add && (start.tab === "copies" || start.tab === "contents")
  );
  const shared = { draft, setDraft, setTab, data: editorData };

  function transaction(activity: Activity) {
    return { activity, originalActivity, catalog, originalCatalog };
  }
  function save(activity: Activity) {
    try {
      onSave(transaction(activity));
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudieron guardar los cambios.");
      return false;
    }
  }
  const contents = useGameContentsController({
    ...shared,
    initialEditingContentId: initial.contentId,
    initialSnapshot: initial.contentSnapshot,
    onDirectSave: directAdd ? save : undefined,
  });
  const copies = useGameCopiesController({
    ...shared,
    catalog,
    setCatalog,
    createCatalogEntry,
    initialEditingCopyId: initial.copyId ?? null,
    initialSnapshot: initial.copySnapshot,
    onDirectSave: directAdd ? save : undefined,
  });
  function patch<K extends keyof Activity>(key: K, value: Activity[K]) {
    setDraft(current => ({ ...current, [key]: value }));
  }
  const relationEditing = Boolean(contents.editingContentId || copies.editingCopyId);
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!relationEditing && draft.title.trim()) save(draft);
  }
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(initial.draft) ||
    JSON.stringify(catalog) !== JSON.stringify(originalCatalog);

  return {
    isNew,
    draft,
    setDraft,
    tab,
    setTab,
    patch,
    submit,
    editorData,
    dirty,
    directAdd,
    error,
    relationEditing,
    ...contents,
    ...copies,
  };
}

export type GameEditorController = ReturnType<typeof useGameEditor>;
