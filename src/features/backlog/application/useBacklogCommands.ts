import { useEffect, useRef, useState } from "react";
import { useUnsavedChanges } from "../../../shared/ui";
import { clearWorkspaceTracking } from "../../../shared/kernel/workspaces";
import type { QuestData } from "../../../shared/kernel/quest";
import { beginDemoSession, restoreDemoSession } from "./demoSession";
import type { BacklogStorage } from "./ports";

export interface BacklogNotification {
  message: string;
  undo: boolean;
}

export function useBacklogCommands(initialData: QuestData, storage: BacklogStorage) {
  const [data, renderData] = useState<QuestData>(() => storage.load(structuredClone(initialData)));
  const latest = useRef(data);
  function setData(next: QuestData | ((current: QuestData) => QuestData)) {
    const value = typeof next === "function" ? next(latest.current) : next;
    latest.current = value;
    renderData(value);
  }
  const [demoSnapshot, setDemoSnapshot] = useState<QuestData | null>(() =>
    storage.loadDemoSnapshot()
  );
  const [notification, setNotification] = useState<BacklogNotification | null>(null);
  const [undoSnapshots, setUndoSnapshots] = useState<QuestData[]>([]);
  const undoSnapshot = undoSnapshots.at(-1);

  const [storageError, setStorageError] = useState("");
  useUnsavedChanges(Boolean(storageError));
  useEffect(() => {
    let message = "";
    try {
      storage.save(data);
    } catch (error) {
      message =
        error instanceof Error ? error.message : "No se pudieron guardar los datos locales.";
    }
    const timeout = window.setTimeout(() => setStorageError(message), 0);
    return () => window.clearTimeout(timeout);
  }, [data, storage]);
  useEffect(() => {
    if (!notification) return;
    const timeout = window.setTimeout(() => setNotification(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [notification]);

  function update(updater: (current: QuestData) => QuestData) {
    setData(updater);
  }

  function commit(updater: (current: QuestData) => QuestData, message: string, canUndo = true) {
    const data = latest.current;
    const next = updater(data);
    if (next === data) {
      notify("No se aplicaron cambios.");
      return;
    }
    if (canUndo && next !== data)
      setUndoSnapshots(previous => [...previous.slice(-9), structuredClone(data)]);
    else if (
      !canUndo &&
      (next.games !== data.games ||
        next.catalogs !== data.catalogs ||
        next.platforms !== data.platforms ||
        next.queue !== data.queue ||
        next.missions !== data.missions)
    )
      setUndoSnapshots([]);
    setData(next);
    setNotification({ message, undo: canUndo });
  }

  /** Validate and persist a complete draft before closing its editor. A failed write leaves UI state unchanged. */
  function commitPersisted(updater: (current: QuestData) => QuestData, message: string) {
    const previous = latest.current;
    const next = updater(previous);
    if (next === previous) return;
    storage.save(next);
    commit(() => next, message);
  }

  function notify(message: string) {
    setNotification({ message, undo: false });
  }

  function dismissNotification() {
    setNotification(null);
  }

  function undo() {
    if (!undoSnapshot) return;
    setData(current => ({
      ...undoSnapshot,
      preferences: {
        ...current.preferences,
        quickCopyPresets: undoSnapshot.preferences.quickCopyPresets,
        quickCopyPresetsReady: undoSnapshot.preferences.quickCopyPresetsReady,
        ownershipDisplayRules: undoSnapshot.preferences.ownershipDisplayRules,
      },
    }));
    setUndoSnapshots(previous => previous.slice(0, -1));
    setNotification({ message: "Última acción deshecha.", undo: undoSnapshots.length > 1 });
  }

  function replace(imported: QuestData) {
    try {
      storage.replace?.(imported);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "No se pudo importar el respaldo.");
      return false;
    }
    setData(imported);
    setUndoSnapshots([]);
    notify("Respaldo importado y migrado correctamente.");
    return true;
  }

  function reset() {
    try {
      storage.clear();
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "No se pudo restaurar el espacio.");
      return false;
    }
    setData(
      storage.activeWorkspace?.() && storage.activeWorkspace() !== "default"
        ? clearWorkspaceTracking(data, data.meta.title)
        : structuredClone(initialData)
    );
    setUndoSnapshots([]);
    notify("Datos restaurados al respaldo inicial.");
    return true;
  }

  function startDemo(example: QuestData) {
    const session = beginDemoSession(data, example, demoSnapshot);
    try {
      if (!demoSnapshot) storage.saveDemoSnapshot(session.snapshot);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "No se pudo respaldar el espacio.");
      return data;
    }
    setDemoSnapshot(session.snapshot);
    setData(session.data);
    setUndoSnapshots([]);
    notify("Demostración temporal iniciada. Tus datos reales están respaldados.");
    return session.data;
  }

  function restoreDemo() {
    if (!demoSnapshot) return null;
    const restored = restoreDemoSession(demoSnapshot);
    try {
      if (storage.replace) storage.replace(restored);
      else storage.save(restored);
      storage.clearDemoSnapshot();
    } catch (error) {
      setStorageError(
        error instanceof Error ? error.message : "No se pudo recuperar la demostración."
      );
      return null;
    }
    setDemoSnapshot(null);
    setData(restored);
    setUndoSnapshots([]);
    notify("Tus datos anteriores fueron restaurados.");
    return restored;
  }

  function keepDemo() {
    storage.clearDemoSnapshot();
    setDemoSnapshot(null);
    setUndoSnapshots([]);
    notify("La demostración quedó guardada como tus datos principales.");
  }

  return {
    data,
    storageError,
    notification,
    canUndo: Boolean(undoSnapshot),
    demoActive: Boolean(demoSnapshot),
    update,
    commit,
    commitPersisted,
    notify,
    dismissNotification,
    undo,
    replace,
    reset,
    startDemo,
    restoreDemo,
    keepDemo,
    exportData: () => storage.export(latest.current),
  };
}
