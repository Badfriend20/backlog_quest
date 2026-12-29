import type {
  Activity,
  Capability,
  Catalogs,
  Profile,
  SpaceDocument,
  Bundle,
  Appearance,
  Priority,
  Settings,
} from "../domain/model";
import { validateDocument } from "../domain/validate";
import { activeSpace, WorkspaceError } from "./workspace";
import type { Workspace, WorkspaceContent } from "./workspace";

export const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
export const invalid = (message: string): never => {
  throw new WorkspaceError("input", message);
};
function title(value: string) {
  return value.trim() || invalid("Escribe un nombre.");
}
export const profileCapabilities: Record<Profile, Capability[]> = {
  generic: [],
  gaming: ["parts", "accesses", "resources", "environments", "planning", "progress"],
  reading: ["accesses", "progress", "planning"],
  learning: ["parts", "progress", "sessions", "goals"],
  projects: ["parts", "progress", "goals", "planning"],
  custom: [],
};
export const profileNames: Record<Profile, string> = {
  generic: "General",
  gaming: "Videojuegos",
  reading: "Lectura",
  learning: "Aprendizaje",
  projects: "Proyectos",
  custom: "Personalizado",
};
const refs = new Set([
  "id",
  "accessId",
  "accessPresetIds",
  "activeSavedThemeId",
  "activityId",
  "dependencyIds",
  "environmentId",
  "environmentIds",
  "executionId",
  "methodId",
  "partId",
  "platformId",
  "preferredSlotId",
  "preferredSlotProfileId",
  "resourceId",
  "slotId",
  "slotIds",
]);
/** Only contract identity fields are remapped; text, URLs, dates, snapshot labels stay intact. */
function reidentify<T>(data: T): T {
  const mapped = new Map<string, string>();
  const map = (v: string) => {
    if (!mapped.has(v)) mapped.set(v, id());
    return mapped.get(v)!;
  };
  function walk(node: unknown, key?: string): unknown {
    if (typeof node === "string" && key && refs.has(key)) return map(node);
    if (Array.isArray(node)) return node.map(v => walk(v, key));
    if (node && typeof node === "object")
      return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v, k)]));
    return node;
  }
  return walk(data) as T;
}
const blankCatalogs = (): Catalogs => ({
  resources: [],
  environments: [],
  platforms: [],
  accessMethods: [],
  slots: [],
});
export function newSpace(
  name: string,
  profile: Profile,
  capabilities = profileCapabilities[profile],
  reuse?: Catalogs,
  reuseSettings?: Settings
): SpaceDocument {
  const stamp = now();
  const copied = reidentify({
    catalogs: reuse ?? blankCatalogs(),
    settings: reuseSettings ?? { profile, capabilities },
  });
  return {
    format: "backlog-quest-space",
    schemaVersion: 6,
    space: { id: id(), name: title(name), createdAt: stamp, updatedAt: stamp },
    settings: { ...copied.settings, profile, capabilities: [...capabilities] },
    catalogs: copied.catalogs,
    activities: [],
    planning: { queue: [] },
    events: [],
  };
}
export function copySpace(
  source: SpaceDocument,
  name: string,
  mode: "catalogs" | "configuration" | "withoutHistory" | "complete"
): SpaceDocument {
  if (mode === "catalogs")
    return newSpace(name, source.settings.profile, source.settings.capabilities, source.catalogs);
  if (mode === "configuration")
    return newSpace(
      name,
      source.settings.profile,
      source.settings.capabilities,
      source.catalogs,
      source.settings
    );
  const copy = reidentify(source);
  if (mode === "withoutHistory") {
    copy.events = [];
    for (const a of copy.activities) {
      a.executions = [];
      a.sessions = [];
      delete a.historicalFacts;
      delete a.progress;
      a.parts.forEach(p => {
        delete p.historicalFacts;
      });
      a.goals?.forEach(g => {
        g.done = false;
      });
    }
  }
  copy.space = {
    ...copy.space,
    name: title(name),
    createdAt: now(),
    updatedAt: now(),
    archived: false,
  };
  return copy;
}
export function addSpace(w: Workspace, space: SpaceDocument): WorkspaceContent {
  return {
    spaces: [...w.spaces, space],
    activeSpaceId: space.space.archived ? w.activeSpaceId : space.space.id,
  };
}
export function switchSpace(w: Workspace, spaceId: string): WorkspaceContent {
  if (!w.spaces.some(s => s.space.id === spaceId && !s.space.archived))
    return invalid("El espacio no está disponible.");
  return { spaces: w.spaces, activeSpaceId: spaceId };
}
export function modify(
  w: Workspace,
  spaceId: string,
  fn: (s: SpaceDocument) => void
): WorkspaceContent {
  if (!w.spaces.some(s => s.space.id === spaceId)) return invalid("El espacio no existe.");
  const spaces = w.spaces.map(s => {
    if (s.space.id !== spaceId) return s;
    const updated = structuredClone(s);
    fn(updated);
    updated.space.updatedAt = now();
    validateDocument(updated);
    return updated;
  });
  const active =
    spaces.find(s => s.space.id === w.activeSpaceId && !s.space.archived) ??
    spaces.find(s => !s.space.archived);
  return { spaces, activeSpaceId: active?.space.id ?? null };
}
export const archiveSpace = (w: Workspace, spaceId: string, archived: boolean) =>
  modify(w, spaceId, s => {
    s.space.archived = archived;
  });
export const clearSpace = (w: Workspace, spaceId: string, confirmation: string) =>
  modify(w, spaceId, s => {
    if (s.space.archived || w.activeSpaceId !== spaceId)
      invalid("Solo se puede vaciar el espacio activo.");
    if (confirmation !== s.space.name) invalid("El nombre de confirmación no coincide.");
    s.activities = [];
    s.planning.queue = [];
    s.events = [];
  });
export function deleteArchivedSpace(
  w: Workspace,
  spaceId: string,
  confirmation: string
): WorkspaceContent {
  const s = w.spaces.find(s => s.space.id === spaceId) ?? invalid("El espacio no existe.");
  if (!s.space.archived || w.activeSpaceId === spaceId)
    invalid("Archiva el espacio antes de eliminarlo.");
  if (confirmation !== s.space.name) invalid("El nombre de confirmación no coincide.");
  return { spaces: w.spaces.filter(s => s.space.id !== spaceId), activeSpaceId: w.activeSpaceId };
}
export const renameSpace = (w: Workspace, spaceId: string, name: string) =>
  modify(w, spaceId, s => {
    s.space.name = title(name);
  });
export const setAppearance = (w: Workspace, spaceId: string, appearance: Appearance) =>
  modify(w, spaceId, s => {
    s.settings.appearance = { ...s.settings.appearance, ...appearance };
  });
export const setCapabilities = (w: Workspace, spaceId: string, capabilities: Capability[]) =>
  modify(w, spaceId, s => {
    s.settings.capabilities = [...capabilities];
  });
export function createActivity(w: Workspace, value: string): WorkspaceContent {
  const space = activeSpace(w) ?? invalid("Primero crea un espacio.");
  const activity: Activity = {
    id: id(),
    title: title(value),
    priority: "normal",
    availability: "unrestricted",
    parts: [],
    accesses: [],
    executions: [],
    sessions: [],
  };
  return modify(w, space.space.id, s => {
    s.activities.push(activity);
  });
}
export function changeActivityPriority(
  w: Workspace,
  activityId: string,
  priority: Priority
): WorkspaceContent {
  const space = activeSpace(w) ?? invalid("Primero crea un espacio.");
  return modify(w, space.space.id, s => {
    const a = s.activities.find(a => a.id === activityId) ?? invalid("Actividad no encontrada.");
    a.priority = priority;
  });
}
export interface ImportPreview {
  revision: number;
  source: SpaceDocument[];
  collisions: string[];
}
export function previewImport(text: string, w: Workspace): ImportPreview {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return invalid("El archivo no contiene JSON válido.");
  }
  const document = validateDocument(raw);
  const source = document.format === "backlog-quest-space" ? [document] : document.spaces;
  return {
    revision: w.revision,
    source,
    collisions: source
      .filter(s => w.spaces.some(x => x.space.id === s.space.id))
      .map(s => s.space.id),
  };
}
export function applyImport(
  w: Workspace,
  p: ImportPreview,
  mode: "copies" | "preserve" | "replace"
): WorkspaceContent {
  if (w.revision !== p.revision)
    throw new WorkspaceError(
      "conflict",
      "Los datos cambiaron desde la vista previa. Revisa el archivo nuevamente."
    );
  if (mode === "preserve" && p.collisions.length)
    return invalid(
      "Hay espacios con la misma identidad. Importa como copias o confirma reemplazo."
    );
  const incoming = p.source.map(s =>
    mode === "copies" ? copySpace(s, s.space.name + " (copia)", "complete") : structuredClone(s)
  );
  // Keep an imported archived space archived, including copies.
  if (mode === "copies")
    incoming.forEach((s, i) => {
      s.space.archived = p.source[i].space.archived ?? false;
    });
  const spaces = w.spaces
    .filter(s => mode !== "replace" || !p.collisions.includes(s.space.id))
    .concat(incoming);
  const active =
    spaces.find(s => s.space.id === w.activeSpaceId && !s.space.archived) ??
    incoming.find(s => !s.space.archived) ??
    spaces.find(s => !s.space.archived);
  return { spaces, activeSpaceId: active?.space.id ?? null };
}
export function exportSpace(w: Workspace, all: boolean): SpaceDocument | Bundle {
  if (all) {
    if (!w.spaces.length) return invalid("No hay espacios para exportar.");
    return {
      format: "backlog-quest-bundle",
      schemaVersion: 6,
      spaces: structuredClone(w.spaces),
      exportedAt: now(),
    };
  }
  return structuredClone(activeSpace(w) ?? invalid("No hay espacio activo."));
}
