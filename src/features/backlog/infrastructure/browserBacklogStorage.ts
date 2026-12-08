import type { QuestData } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../application/ports";
import { isCurrentBacklog, normalizeBacklog } from "./migration";
import {
  DEFAULT_WORKSPACE,
  emptyWorkspace,
  type WorkspaceInfo,
} from "../../../shared/kernel/workspaces";

const WORKSPACES_KEY = "backlog-quest:workspaces:v1";
const ACTIVE_KEY = "backlog-quest:active-workspace:v1";
const DEFAULT_NAME_KEY = "backlog-quest:default-workspace-name:v1";
function listWorkspaces(): WorkspaceInfo[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(WORKSPACES_KEY) ?? "[]");
    if (Array.isArray(parsed))
      return [
        {
          ...DEFAULT_WORKSPACE,
          name: localStorage.getItem(DEFAULT_NAME_KEY) || DEFAULT_WORKSPACE.name,
        },
        ...parsed.filter(
          (item): item is WorkspaceInfo =>
            item &&
            typeof item.id === "string" &&
            item.id !== "default" &&
            typeof item.name === "string"
        ),
      ];
  } catch {
    /* The original workspace remains accessible. */
  }
  return [DEFAULT_WORKSPACE];
}
function readActiveWorkspace() {
  try {
    if (typeof localStorage === "undefined") return "default";
    const requested = sessionStorage.getItem(ACTIVE_KEY) ?? localStorage.getItem(ACTIVE_KEY);
    return listWorkspaces().find(item => item.id === requested)?.id ?? "default";
  } catch {
    return "default";
  }
}
const activeId = readActiveWorkspace();
function scopedKey(key: string, id = activeId) {
  return id === "default" ? key : `${key}:${id}`;
}
const DATA_KEY = "backlog-quest:data:v2";
const STORAGE_KEY = scopedKey(DATA_KEY);
const DEMO_SNAPSHOT_KEY = scopedKey("backlog-quest:demo-snapshot:v2");
const SAFETY_KEY = scopedKey("backlog-quest:previous-data:v2");
let recoveryRequired = false;
let observedRaw: string | null = null;

function loadBacklog(fallback: QuestData): QuestData {
  recoveryRequired = false;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    observedRaw = raw;
    try {
      sessionStorage.setItem(ACTIVE_KEY, activeId);
    } catch {
      /* The data key remains scoped for this page. */
    }
    if (raw) return normalizeBacklog(JSON.parse(raw));
    if (activeId !== "default")
      return emptyWorkspace(
        fallback,
        listWorkspaces().find(item => item.id === activeId)?.name ?? "Espacio"
      );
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
  if (previous !== observedRaw && previous !== serialized)
    throw new Error(
      "Otra pestaña modificó este espacio. Exporta tus cambios y recarga antes de continuar."
    );
  if (previous === serialized) {
    observedRaw = previous;
    return;
  }
  if (previous !== null) localStorage.setItem(SAFETY_KEY, previous);
  localStorage.setItem(STORAGE_KEY, serialized);
  observedRaw = serialized;
}

function replaceBacklog(data: QuestData): void {
  const previous = localStorage.getItem(STORAGE_KEY);
  if (previous !== observedRaw && !recoveryRequired)
    throw new Error("Otra pestaña modificó este espacio. Recarga antes de importar.");
  if (previous !== null) localStorage.setItem(SAFETY_KEY, previous);
  const serialized = JSON.stringify(data);
  localStorage.setItem(STORAGE_KEY, serialized);
  observedRaw = serialized;
  recoveryRequired = false;
}

function readRecovery(): QuestData {
  const raw = localStorage.getItem(SAFETY_KEY);
  if (!raw) throw new Error("No hay un respaldo anterior disponible.");
  return parseBacklogJson(raw);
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
  if (previous !== observedRaw && !recoveryRequired)
    throw new Error("Otra pestaña modificó este espacio. Recarga antes de restaurar.");
  if (previous !== null) localStorage.setItem(SAFETY_KEY, previous);
  localStorage.removeItem(STORAGE_KEY);
  observedRaw = null;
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

function createWorkspace(name: string, source: QuestData) {
  const title = name.trim();
  if (
    !title ||
    listWorkspaces().some(item => item.name.toLocaleLowerCase() === title.toLocaleLowerCase())
  )
    throw new Error("El nombre debe ser único y no estar vacío.");
  saveBacklog(source);
  const item = { id: crypto.randomUUID(), name: title };
  const key = scopedKey(DATA_KEY, item.id);
  localStorage.setItem(key, JSON.stringify(emptyWorkspace(source, title)));
  try {
    localStorage.setItem(
      WORKSPACES_KEY,
      JSON.stringify([...listWorkspaces().filter(entry => entry.id !== "default"), item])
    );
  } catch (error) {
    localStorage.removeItem(key);
    throw error;
  }
  localStorage.setItem(ACTIVE_KEY, item.id);
  sessionStorage.setItem(ACTIVE_KEY, item.id);
  window.location.reload();
}
function switchWorkspace(id: string, current: QuestData) {
  if (!listWorkspaces().some(item => item.id === id)) throw new Error("Espacio no encontrado.");
  if (id === activeId) return;
  saveBacklog(current);
  localStorage.setItem(ACTIVE_KEY, id);
  sessionStorage.setItem(ACTIVE_KEY, id);
  window.location.reload();
}

function renameWorkspace(id: string, name: string) {
  const title = name.trim();
  const list = listWorkspaces();
  if (
    !title ||
    !list.some(item => item.id === id) ||
    list.some(item => item.id !== id && item.name.toLocaleLowerCase() === title.toLocaleLowerCase())
  )
    throw new Error("El nombre debe ser único y no estar vacío.");
  if (id === "default") localStorage.setItem(DEFAULT_NAME_KEY, title);
  else
    localStorage.setItem(
      WORKSPACES_KEY,
      JSON.stringify(
        list
          .filter(item => item.id !== "default")
          .map(item => (item.id === id ? { ...item, name: title } : item))
      )
    );
}
function exportWorkspaces(current: QuestData) {
  saveBacklog(current);
  const spaces = listWorkspaces().map(item => ({
    ...item,
    data: localStorage.getItem(scopedKey(DATA_KEY, item.id)),
    previous: localStorage.getItem(scopedKey("backlog-quest:previous-data:v2", item.id)),
    demoSnapshot: localStorage.getItem(scopedKey("backlog-quest:demo-snapshot:v2", item.id)),
  }));
  const url = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ format: "backlog-quest-workspaces", version: 1, spaces }, null, 2)],
      { type: "application/json" }
    )
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "backlog-quest-espacios.json";
  anchor.click();
  URL.revokeObjectURL(url);
}

type BundleSpace = {
  name: string;
  data: string | null;
  previous?: string | null;
  demoSnapshot?: string | null;
};
type ImportedSpace = {
  id: string;
  name: string;
  data: QuestData;
  previous?: string | null;
  demoSnapshot?: string | null;
};
function prepareSpaces(spaces: BundleSpace[], existing: WorkspaceInfo[]): ImportedSpace[] {
  const names = new Set(existing.map(item => item.name.toLocaleLowerCase()));
  return spaces
    .filter(item => item.data !== null)
    .map(item => {
      if (typeof item.name !== "string" || !item.name.trim() || typeof item.data !== "string")
        throw new Error("Espacio inválido.");
      const data = normalizeBacklog(JSON.parse(item.data));
      let name = item.name.trim();
      let suffix = 2;
      while (names.has(name.toLocaleLowerCase())) name = `${item.name} (${suffix++})`;
      names.add(name.toLocaleLowerCase());
      return {
        id: crypto.randomUUID(),
        name,
        data,
        previous: item.previous,
        demoSnapshot: item.demoSnapshot,
      };
    });
}
function writeImportedSpace(entry: ImportedSpace, written: string[]) {
  const records = [
    [DATA_KEY, JSON.stringify(entry.data)],
    ["backlog-quest:previous-data:v2", entry.previous],
    ["backlog-quest:demo-snapshot:v2", entry.demoSnapshot],
  ] as const;
  for (const [kind, raw] of records) {
    if (typeof raw !== "string") continue;
    const key = scopedKey(kind, entry.id);
    localStorage.setItem(key, raw);
    written.push(key);
  }
}
function importWorkspaces(text: string): number {
  const bundle = JSON.parse(text) as { format?: string; version?: number; spaces?: BundleSpace[] };
  if (
    bundle.format !== "backlog-quest-workspaces" ||
    bundle.version !== 1 ||
    !Array.isArray(bundle.spaces)
  )
    throw new Error("Formato de espacios no compatible.");
  const existing = listWorkspaces();
  const entries = prepareSpaces(bundle.spaces, existing);
  const written: string[] = [];
  try {
    for (const entry of entries) writeImportedSpace(entry, written);
    localStorage.setItem(
      WORKSPACES_KEY,
      JSON.stringify([
        ...existing.filter(item => item.id !== "default"),
        ...entries.map(({ id, name }) => ({ id, name })),
      ])
    );
  } catch (error) {
    for (const key of written) localStorage.removeItem(key);
    throw error;
  }
  return entries.length;
}

export const browserBacklogStorage: BacklogStorage = {
  importWorkspaces,
  renameWorkspace,
  exportWorkspaces,
  workspaces: listWorkspaces,
  activeWorkspace: () => activeId,
  createWorkspace,
  switchWorkspace,
  load: loadBacklog,
  save: saveBacklog,
  replace: replaceBacklog,
  exportRecovery,
  readRecovery,
  clear: clearBacklog,
  loadDemoSnapshot,
  saveDemoSnapshot,
  clearDemoSnapshot,
  parse: parseBacklogJson,
  export: exportBacklog,
};
