import type { SpaceDocument } from "../domain/model";
import { validateDocument } from "../domain/validate";

export interface Workspace {
  revision: number;
  activeSpaceId: string | null;
  spaces: SpaceDocument[];
}
export const emptyWorkspace = (): Workspace => ({ revision: 0, activeSpaceId: null, spaces: [] });
export type WorkspaceContent = Omit<Workspace, "revision">;
export class WorkspaceError extends Error {
  constructor(
    public readonly code: "conflict" | "storage" | "corrupt" | "recovery" | "input",
    message: string
  ) {
    super(message);
    this.name = "WorkspaceError";
  }
}
export function assertWorkspace(data: Workspace) {
  if (!Number.isSafeInteger(data.revision) || data.revision < 0 || !Array.isArray(data.spaces))
    throw new WorkspaceError("corrupt", "El almacenamiento no es válido.");
  if (data.spaces.length)
    validateDocument({ format: "backlog-quest-bundle", schemaVersion: 6, spaces: data.spaces });
  if (
    data.activeSpaceId !== null &&
    !data.spaces.some(s => s.space.id === data.activeSpaceId && !s.space.archived)
  )
    throw new WorkspaceError("corrupt", "El espacio activo no existe o está archivado.");
  if (data.activeSpaceId === null && data.spaces.some(s => !s.space.archived))
    throw new WorkspaceError("corrupt", "Hay espacios activos pero ninguno seleccionado.");
}
export interface Repository {
  load(): Promise<Workspace>;
  commit(expectedRevision: number, content: WorkspaceContent): Promise<Workspace>;
  recovery(): Promise<Workspace | null>;
  restore(expectedRevision: number): Promise<Workspace>;
}
export const activeSpace = (w: Workspace) => w.spaces.find(s => s.space.id === w.activeSpaceId);
