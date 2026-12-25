import { duplicateWorkspaceData } from "../../../shared/kernel/workspaceCopy";
import { serializeSpaceDocument } from "./spaceDocument";
import type { QuestData } from "../../../shared/kernel/quest";
import { clearWorkspaceTracking, type WorkspaceInfo } from "../../../shared/kernel/workspaces";
import { decodeSpaceDocument } from "./spaceDocument";
import {
  assertUniqueWorkspaceName,
  DATA_KEY,
  DEMO_KEY,
  PREVIOUS_KEY,
  readWorkspaceRegistry,
  workspaceKey,
  writeWorkspaceRegistry,
} from "./workspaceRegistry";

export function dataFor(id: string): QuestData {
  const raw = localStorage.getItem(workspaceKey(DATA_KEY, id));
  if (!raw) throw new Error("No hay datos guardados para este espacio.");
  return decodeSpaceDocument(JSON.parse(raw));
}

function checkDemo(id: string) {
  if (localStorage.getItem(workspaceKey(DEMO_KEY, id)) !== null)
    throw new Error("Primero restaura o conserva la demostración de este espacio.");
}

function secondaryInactive(id: string, active: string, list: WorkspaceInfo[]) {
  if (id === "default" || id === active)
    throw new Error("El espacio principal y el espacio activo están protegidos.");
  const item = list.find(entry => entry.id === id);
  if (!item) throw new Error("Espacio no encontrado.");
  return item;
}

export function addWorkspace(name: string, data: QuestData): WorkspaceInfo {
  const list = readWorkspaceRegistry();
  const title = assertUniqueWorkspaceName(name, list);
  const item = { id: crypto.randomUUID(), name: title };
  const key = workspaceKey(DATA_KEY, item.id);
  const copy = { ...data, meta: { ...data.meta, title, updatedAt: new Date().toISOString() } };
  localStorage.setItem(key, serializeSpaceDocument(copy));
  try {
    writeWorkspaceRegistry([...list, item]);
  } catch (error) {
    localStorage.removeItem(key);
    throw error;
  }
  return item;
}

export function duplicateStoredWorkspace(id: string, name: string) {
  if (!readWorkspaceRegistry().some(item => item.id === id))
    throw new Error("Espacio no encontrado.");
  checkDemo(id);
  addWorkspace(name, duplicateWorkspaceData(dataFor(id), name));
}

export function changeWorkspaceArchive(id: string, archived: boolean, active: string) {
  const list = readWorkspaceRegistry();
  const item = secondaryInactive(id, active, list);
  if (archived) checkDemo(id);
  writeWorkspaceRegistry(list.map(entry => (entry.id === id ? { ...item, archived } : entry)));
}

export function emptyStoredWorkspace(id: string, active: string) {
  const item = secondaryInactive(id, active, readWorkspaceRegistry());
  if (item.archived) throw new Error("Restaura el espacio antes de vaciarlo.");
  checkDemo(id);
  const key = workspaceKey(DATA_KEY, id);
  const raw = localStorage.getItem(key);
  if (raw === null) throw new Error("No hay datos guardados para vaciar.");
  const data = decodeSpaceDocument(JSON.parse(raw));
  const empty = serializeSpaceDocument(clearWorkspaceTracking(data, item.name));
  localStorage.setItem(workspaceKey(PREVIOUS_KEY, id), raw);
  localStorage.setItem(key, empty);
}

export function deleteStoredWorkspace(id: string, active: string) {
  const list = readWorkspaceRegistry();
  const item = secondaryInactive(id, active, list);
  if (!item.archived) throw new Error("Archiva el espacio antes de eliminarlo definitivamente.");
  // Remove the registry entry first: if that write fails, every backup remains intact.
  writeWorkspaceRegistry(list.filter(entry => entry.id !== id));
  for (const kind of [DATA_KEY, PREVIOUS_KEY, DEMO_KEY])
    localStorage.removeItem(workspaceKey(kind, id));
}
