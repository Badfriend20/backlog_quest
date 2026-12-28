import { assertWorkspace, emptyWorkspace, WorkspaceError } from "../application/workspace";
import type { Repository, Workspace, WorkspaceContent } from "../application/workspace";
import type { SpaceDocument } from "../domain/model";

const DB_NAME = "backlog-quest-v6";
type Metadata = {
  revision: number;
  activeSpaceId: string | null;
  previous: Workspace | null;
  spaceIds: string[];
};
type Records = { meta: Metadata | undefined; spaces: SpaceDocument[] };
function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function completed(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("Transacción cancelada"));
    tx.onerror = () => reject(tx.error ?? new Error("Error de almacenamiento"));
  });
}
function toWorkspace(records: Records): Workspace {
  if (!records.meta) {
    if (records.spaces.length) throw new WorkspaceError("corrupt", "Faltan metadatos del espacio.");
    return emptyWorkspace();
  }
  const map = new Map(records.spaces.map(s => [s.space.id, s]));
  const ids = records.meta.spaceIds;
  if (
    !Array.isArray(ids) ||
    ids.length !== map.size ||
    new Set(ids).size !== ids.length ||
    ids.some(i => !map.has(i))
  )
    throw new WorkspaceError("corrupt", "El índice de espacios no coincide con los documentos.");
  const current = {
    revision: records.meta.revision,
    activeSpaceId: records.meta.activeSpaceId,
    spaces: ids.map(i => map.get(i)!),
  };
  assertWorkspace(current);
  return current;
}
function wrap(error: unknown): never {
  if (error instanceof WorkspaceError) throw error;
  if (error instanceof DOMException && error.name === "QuotaExceededError")
    throw new WorkspaceError(
      "storage",
      "No hay espacio suficiente. Tus datos anteriores no se modificaron."
    );
  throw new WorkspaceError(
    "storage",
    error instanceof Error ? error.message : "No se pudo acceder al almacenamiento."
  );
}
export class IndexedDbRepository implements Repository {
  private readonly db: Promise<IDBDatabase>;
  constructor(factory: IDBFactory = indexedDB, name = DB_NAME) {
    this.db = new Promise((resolve, reject) => {
      const open = factory.open(name, 1);
      open.onupgradeneeded = () => {
        open.result.createObjectStore("spaces", { keyPath: "space.id" });
        open.result.createObjectStore("meta");
      };
      open.onblocked = () =>
        reject(
          new WorkspaceError(
            "storage",
            "Cierra otras pestañas de Backlog Quest y vuelve a intentar."
          )
        );
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        open.result.onversionchange = () => open.result.close();
        resolve(open.result);
      };
    });
  }
  private async run<T>(
    mode: IDBTransactionMode,
    action: (tx: IDBTransaction, records: Records) => T
  ): Promise<T> {
    try {
      const tx = (await this.db).transaction(["meta", "spaces"], mode);
      const done = completed(tx);
      // Attach rejection handler now so errors before awaiting completion are handled.
      void done.catch(() => {});
      try {
        const [meta, spaces] = await Promise.all([
          request<Metadata | undefined>(tx.objectStore("meta").get("workspace")),
          request<SpaceDocument[]>(tx.objectStore("spaces").getAll()),
        ]);
        const result = action(tx, { meta, spaces });
        await done;
        return result;
      } catch (error) {
        try {
          tx.abort();
        } catch {
          /* already completed/aborted */
        }
        await done.catch(() => {});
        throw error;
      }
    } catch (error) {
      return wrap(error);
    }
  }
  load() {
    return this.run("readonly", (_tx, r) => toWorkspace(r));
  }
  recovery() {
    return this.run("readonly", (_tx, r) => {
      const previous = r.meta?.previous ?? null;
      if (previous) assertWorkspace(previous);
      return previous;
    });
  }
  private write(tx: IDBTransaction, next: Workspace, previous: Workspace | null) {
    assertWorkspace(next);
    const spaces = tx.objectStore("spaces");
    spaces.clear();
    for (const space of next.spaces) spaces.put(space);
    tx.objectStore("meta").put(
      {
        revision: next.revision,
        activeSpaceId: next.activeSpaceId,
        previous,
        spaceIds: next.spaces.map(s => s.space.id),
      },
      "workspace"
    );
    return next;
  }
  commit(expectedRevision: number, content: WorkspaceContent) {
    return this.run("readwrite", (tx, r) => {
      const current = toWorkspace(r);
      if (current.revision !== expectedRevision)
        throw new WorkspaceError(
          "conflict",
          "Los datos cambiaron en otra pestaña. Recarga antes de guardar."
        );
      return this.write(tx, { ...content, revision: current.revision + 1 }, current);
    });
  }
  restore(expectedRevision: number) {
    return this.run("readwrite", (tx, r) => {
      const revision = r.meta?.revision ?? 0;
      if (revision !== expectedRevision)
        throw new WorkspaceError("conflict", "El respaldo cambió. Vuelve a revisar.");
      const previous = r.meta?.previous;
      if (!previous) throw new WorkspaceError("recovery", "Todavía no hay un respaldo anterior.");
      assertWorkspace(previous);
      let current: Workspace | null = null;
      try {
        current = toWorkspace(r);
      } catch {
        /* recover last valid snapshot, never preserve corrupt data as backup */
      }
      return this.write(tx, { ...previous, revision: revision + 1 }, current);
    });
  }
  /** Recovery metadata can be inspected even if current documents fail validation. */
  recoveryRevision() {
    return this.run("readonly", (_tx, r) => r.meta?.revision ?? 0);
  }
  async close() {
    (await this.db).close();
  }
}
