import type { WorkspaceInfo } from "../../../shared/kernel/workspaces";
import { DEFAULT_WORKSPACE } from "../../../shared/kernel/workspaces";

export const WORKSPACES_KEY = "backlog-quest:workspaces:v1";
export const ACTIVE_KEY = "backlog-quest:active-workspace:v1";
export const DEFAULT_NAME_KEY = "backlog-quest:default-workspace-name:v1";
export const DATA_KEY = "backlog-quest:data:v2";
export const PREVIOUS_KEY = "backlog-quest:previous-data:v2";
export const DEMO_KEY = "backlog-quest:demo-snapshot:v2";

function validWorkspace(item: WorkspaceInfo) {
  return (
    item &&
    typeof item.id === "string" &&
    Boolean(item.id) &&
    item.id !== "default" &&
    typeof item.name === "string" &&
    Boolean(item.name.trim()) &&
    (item.archived === undefined || typeof item.archived === "boolean")
  );
}

export function readWorkspaceRegistry(): WorkspaceInfo[] {
  const parsed = JSON.parse(localStorage.getItem(WORKSPACES_KEY) ?? "[]") as WorkspaceInfo[];
  if (
    !Array.isArray(parsed) ||
    !parsed.every(validWorkspace) ||
    new Set(parsed.map(item => item.id)).size !== parsed.length
  )
    throw new Error("El registro de espacios no es válido. No se ha modificado.");
  return [
    {
      ...DEFAULT_WORKSPACE,
      name: localStorage.getItem(DEFAULT_NAME_KEY) || DEFAULT_WORKSPACE.name,
    },
    ...parsed,
  ];
}

export function listWorkspaces(): WorkspaceInfo[] {
  try {
    return readWorkspaceRegistry();
  } catch {
    return [DEFAULT_WORKSPACE];
  }
}

export function writeWorkspaceRegistry(list: WorkspaceInfo[]) {
  localStorage.setItem(WORKSPACES_KEY, JSON.stringify(list.filter(item => item.id !== "default")));
}

export function workspaceKey(key: string, id: string) {
  return id === "default" ? key : `${key}:${id}`;
}

export function assertWorkspaceWritable(id: string) {
  if (id === "default") return;
  if (!readWorkspaceRegistry().some(item => item.id === id && !item.archived))
    throw new Error(
      "Este espacio fue archivado o eliminado en otra pestaña. Recarga antes de continuar."
    );
}

export function assertUniqueWorkspaceName(name: string, list: WorkspaceInfo[], except?: string) {
  const title = name.trim();
  if (
    !title ||
    title.length > 60 ||
    list.some(
      item => item.id !== except && item.name.toLocaleLowerCase() === title.toLocaleLowerCase()
    )
  )
    throw new Error("El nombre debe ser único y contener entre 1 y 60 caracteres.");
  return title;
}
