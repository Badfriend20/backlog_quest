import type { QuestData } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../application/ports";
import { isCurrentBacklog, normalizeBacklog } from "./migration";

const STORAGE_KEY = "backlog-quest:data:v2";
const DEMO_SNAPSHOT_KEY = "backlog-quest:demo-snapshot:v2";
const SAFETY_KEY = "backlog-quest:previous-data:v2";
let recoveryRequired = false;

function loadBacklog(fallback: QuestData): QuestData {
  recoveryRequired = false;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeBacklog(JSON.parse(raw));
  } catch {
    recoveryRequired = true;
  }
  return fallback;
}

function saveBacklog(data: QuestData): void {
  if (recoveryRequired)
    throw new Error(
      "El respaldo local no se pudo leer. Se conserva sin cambios; exporta o recupera los datos antes de continuar."
    );
  const serialized = JSON.stringify(data);
  const previous = localStorage.getItem(STORAGE_KEY);
  if (previous === serialized) return;
  if (previous !== null) localStorage.setItem(SAFETY_KEY, previous);
  localStorage.setItem(STORAGE_KEY, serialized);
}

function replaceBacklog(data: QuestData): void {
  const previous = localStorage.getItem(STORAGE_KEY);
  if (previous !== null) localStorage.setItem(SAFETY_KEY, previous);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  recoveryRequired = false;
}

function exportRecovery(): void {
  const raw = recoveryRequired
    ? localStorage.getItem(STORAGE_KEY)
    : localStorage.getItem(SAFETY_KEY);
  if (!raw) throw new Error("No hay respaldo de recuperación disponible.");
  const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "backlog-quest-recuperacion.json";
  anchor.click();
  URL.revokeObjectURL(url);
}

function clearBacklog(): void {
  const previous = localStorage.getItem(STORAGE_KEY);
  if (previous !== null) localStorage.setItem(SAFETY_KEY, previous);
  localStorage.removeItem(STORAGE_KEY);
  recoveryRequired = false;
}

function loadDemoSnapshot(): QuestData | null {
  try {
    const raw = localStorage.getItem(DEMO_SNAPSHOT_KEY);
    return raw ? normalizeBacklog(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveDemoSnapshot(data: QuestData): void {
  localStorage.setItem(DEMO_SNAPSHOT_KEY, JSON.stringify(data));
}

function clearDemoSnapshot(): void {
  localStorage.removeItem(DEMO_SNAPSHOT_KEY);
}

function parseBacklogJson(text: string): QuestData {
  return normalizeBacklog(JSON.parse(text) as unknown);
}

function exportBacklog(data: QuestData): void {
  const updated: QuestData = {
    ...data,
    meta: { ...data.meta, updatedAt: new Date().toISOString() },
  };
  if (!isCurrentBacklog(updated)) throw new Error("No se pudo preparar el respaldo.");
  const blob = new Blob([JSON.stringify(updated, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `backlog-quest-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export const browserBacklogStorage: BacklogStorage = {
  load: loadBacklog,
  save: saveBacklog,
  replace: replaceBacklog,
  exportRecovery,
  clear: clearBacklog,
  loadDemoSnapshot,
  saveDemoSnapshot,
  clearDemoSnapshot,
  parse: parseBacklogJson,
  export: exportBacklog,
};
