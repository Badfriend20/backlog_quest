import { createIndependentWorkspace } from "../../../shared/kernel/workspaceCreation";
import defaultBacklog from "../../../data/backlog.json";
import { serializeSpaceDocument } from "./spaceDocument";
import type { QuestData } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../application/ports";
import { isCurrentBacklog, normalizeBacklog } from "./migration";
import {
  describeWorkspace,
  emptyCatalogSelection,
  type WorkspaceInfo,
  type WorkspaceCreation,
} from "../../../shared/kernel/workspaces";
import {
  ACTIVE_KEY,
  DATA_KEY,
  DEFAULT_NAME_KEY,
  DEMO_KEY,
  PREVIOUS_KEY,
  assertUniqueWorkspaceName,
  assertWorkspaceWritable,
  listWorkspaces,
  readWorkspaceRegistry,
  workspaceKey,
  writeWorkspaceRegistry,
} from "./workspaceRegistry";
import {
  addWorkspace,
  dataFor,
  changeWorkspaceArchive,
  deleteStoredWorkspace,
  duplicateStoredWorkspace,
  emptyStoredWorkspace,
} from "./workspaceManagement";

function readActiveWorkspace() {
  try {
    if (typeof localStorage === "undefined") return "default";
    const requested = sessionStorage.getItem(ACTIVE_KEY) ?? localStorage.getItem(ACTIVE_KEY);
    return listWorkspaces().find(item => item.id === requested && !item.archived)?.id ?? "default";
  } catch {
    return "default";
  }
}
const activeId = readActiveWorkspace();
function scopedKey(key: string, id = activeId) {
  return workspaceKey(key, id);
}
const STORAGE_KEY = scopedKey(DATA_KEY);
const DEMO_SNAPSHOT_KEY = scopedKey(DEMO_KEY);
const SAFETY_KEY = scopedKey(PREVIOUS_KEY);
let recoveryRequired = false;
let observedRaw: string | null = null;

function withWorkspaceName(data: QuestData): QuestData {
  const name =
    activeId === "default"
      ? localStorage.getItem(DEFAULT_NAME_KEY)
      : readWorkspaceRegistry().find(item => item.id === activeId)?.name;
  return name && name !== data.meta.title ? { ...data, meta: { ...data.meta, title: name } } : data;
}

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
    if (raw) return withWorkspaceName(normalizeBacklog(JSON.parse(raw)));
    if (activeId !== "default")
      return createIndependentWorkspace(normalizeBacklog(defaultBacklog), fallback, {
        name: listWorkspaces().find(item => item.id === activeId)?.name ?? "Espacio",
        sourceId: activeId,
        profile: "generic",
        customVocabulary: {},
        catalogs: emptyCatalogSelection(),
        suggestedCatalogs: false,
        appearance: false,
        planning: false,
      });
  } catch {
    recoveryRequired = true;
  }
  return fallback;
}

function saveBacklog(data: QuestData): void {
  assertWorkspaceWritable(activeId);
  if (recoveryRequired)
    throw new Error(
      "El respaldo local no se pudo leer. Se conserva sin cambios; exporta o recupera los datos antes de continuar."
    );
  const serialized = serializeSpaceDocument(withWorkspaceName(data));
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
  assertWorkspaceWritable(activeId);
  const previous = localStorage.getItem(STORAGE_KEY);
  if (previous !== observedRaw && !recoveryRequired)
    throw new Error("Otra pestaña modificó este espacio. Recarga antes de importar.");
  if (previous !== null) localStorage.setItem(SAFETY_KEY, previous);
  const serialized = serializeSpaceDocument(withWorkspaceName(data));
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
  assertWorkspaceWritable(activeId);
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
  assertWorkspaceWritable(activeId);
  localStorage.setItem(DEMO_SNAPSHOT_KEY, serializeSpaceDocument(data));
}

function clearDemoSnapshot(): void {
  assertWorkspaceWritable(activeId);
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
  const blob = new Blob([serializeSpaceDocument(withWorkspaceName(updated), 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `backlog-quest-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function selectWorkspace(id: string) {
  localStorage.setItem(ACTIVE_KEY, id);
  try {
    sessionStorage.setItem(ACTIVE_KEY, id);
  } catch {
    /* The persistent selection remains available. */
  }
  window.location.reload();
}

function sourceFor(id: string, current: QuestData) {
  const info = readWorkspaceRegistry().find(item => item.id === id);
  if (!info) throw new Error("El espacio de origen ya no existe.");
  if (localStorage.getItem(scopedKey(DEMO_KEY, id)) !== null)
    throw new Error("Primero restaura o conserva la demostración del espacio de origen.");
  return { info, data: id === activeId ? current : dataFor(id) };
}
function workspaceSource(id: string, current: QuestData) {
  const source = sourceFor(id, current);
  return describeWorkspace(source.info, source.data);
}
function createWorkspace(options: WorkspaceCreation, current: QuestData) {
  const source = sourceFor(options.sourceId, current);
  const candidate = createIndependentWorkspace(
    normalizeBacklog(defaultBacklog),
    source.data,
    options
  );
  saveBacklog(current);
  const item = addWorkspace(options.name, candidate);
  try {
    selectWorkspace(item.id);
  } catch {
    throw new Error("El espacio fue creado, pero no se pudo abrir. Selecciónalo en Espacios.");
  }
}

function switchWorkspace(id: string, current: QuestData) {
  if (!readWorkspaceRegistry().some(item => item.id === id && !item.archived))
    throw new Error("Espacio no disponible.");
  if (id === activeId) return;
  saveBacklog(current);
  selectWorkspace(id);
}

function renameWorkspace(id: string, name: string) {
  const list = readWorkspaceRegistry();
  if (!list.some(item => item.id === id)) throw new Error("Espacio no encontrado.");
  const title = assertUniqueWorkspaceName(name, list, id);
  if (id === "default") localStorage.setItem(DEFAULT_NAME_KEY, title);
  else writeWorkspaceRegistry(list.map(item => (item.id === id ? { ...item, name: title } : item)));
}

function duplicateWorkspace(id: string, name: string, current: QuestData) {
  if (id === activeId) saveBacklog(current);
  duplicateStoredWorkspace(id, name);
}

function exportWorkspaces(current: QuestData) {
  saveBacklog(current);
  exportStoredWorkspaces();
}

function exportStoredWorkspaces() {
  const spaces = readWorkspaceRegistry().map(item => ({
    ...item,
    data: localStorage.getItem(scopedKey(DATA_KEY, item.id)),
    previous: localStorage.getItem(scopedKey(PREVIOUS_KEY, item.id)),
    demoSnapshot: localStorage.getItem(scopedKey(DEMO_KEY, item.id)),
  }));
  const url = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ format: "backlog-quest-workspaces", version: 2, spaces }, null, 2)],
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
  archived?: boolean;
  data: string | null;
  previous?: string | null;
  demoSnapshot?: string | null;
};
type ImportedSpace = {
  id: string;
  name: string;
  archived?: boolean;
  data: string | null;
  previous?: string | null;
  demoSnapshot?: string | null;
};
function prepareSpaces(spaces: BundleSpace[], existing: WorkspaceInfo[]): ImportedSpace[] {
  const names = new Set(existing.map(item => item.name.toLocaleLowerCase()));
  return spaces.map(item => {
    if (
      !item ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      (item.data !== null && typeof item.data !== "string") ||
      (item.archived !== undefined && typeof item.archived !== "boolean") ||
      [item.previous, item.demoSnapshot].some(raw => raw != null && typeof raw !== "string")
    )
      throw new Error("Espacio inválido.");
    const baseName = item.name.trim().slice(0, 50);
    let name = baseName;
    let suffix = 2;
    while (names.has(name.toLocaleLowerCase())) name = `${baseName} (${suffix++})`;
    names.add(name.toLocaleLowerCase());
    const parsed = item.data === null ? null : normalizeBacklog(JSON.parse(item.data));
    const data =
      parsed === null
        ? null
        : serializeSpaceDocument({ ...parsed, meta: { ...parsed.meta, title: name } });
    return {
      id: crypto.randomUUID(),
      name,
      archived: item.archived === true,
      data,
      previous: item.previous,
      demoSnapshot: item.demoSnapshot,
    };
  });
}

function writeImportedSpace(entry: ImportedSpace, written: string[]) {
  const records = [
    [DATA_KEY, entry.data],
    [PREVIOUS_KEY, entry.previous],
    [DEMO_KEY, entry.demoSnapshot],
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
    ![1, 2].includes(bundle.version ?? 0) ||
    !Array.isArray(bundle.spaces)
  )
    throw new Error("Formato de espacios no compatible.");
  const existing = readWorkspaceRegistry();
  const entries = prepareSpaces(bundle.spaces, existing);
  const written: string[] = [];
  try {
    for (const entry of entries) writeImportedSpace(entry, written);
    writeWorkspaceRegistry([
      ...existing,
      ...entries.map(({ id, name, archived }) => ({ id, name, archived })),
    ]);
  } catch (error) {
    for (const key of written) localStorage.removeItem(key);
    throw error;
  }
  return entries.length;
}

export const browserBacklogStorage: BacklogStorage = {
  importWorkspaces,
  renameWorkspace,
  duplicateWorkspace,
  setWorkspaceArchived: (id, archived) => changeWorkspaceArchive(id, archived, activeId),
  emptyWorkspace: id => emptyStoredWorkspace(id, activeId),
  deleteWorkspace: id => deleteStoredWorkspace(id, activeId),
  exportWorkspaces,
  exportStoredWorkspaces,
  workspaces: listWorkspaces,
  activeWorkspace: () => activeId,
  createWorkspace,
  workspaceSource,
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
