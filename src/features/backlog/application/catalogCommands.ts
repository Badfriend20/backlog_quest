import type {
  Channel,
  QuestData,
  Resource,
  OwnershipDisplayRules,
} from "../../../shared/kernel/quest";
import { protectExecutionContexts } from "./executionModel";
import type { useBacklogCommands } from "./useBacklogCommands";
import {
  replaceCopyPlatforms,
  replaceOwnershipCatalog,
  replacePlatforms,
} from "./backlogMutations";

/** Change a resource's ranking preference, never its eligibility, identity or relationships. */
export function updateResourcePriority(data: QuestData, id: string, priority: string): QuestData {
  const resource = data.platforms.find(item => item.id === id);
  if (
    !resource ||
    resource.priority === priority ||
    !data.catalogs.priorities.some(item => item.label === priority)
  )
    return data;
  return {
    ...data,
    meta: { ...data.meta, updatedAt: new Date().toISOString() },
    platforms: data.platforms.map(item => (item.id === id ? { ...item, priority } : item)),
  };
}

export function createCatalogCommands({
  commit,
  commitPersisted,
  notify,
}: Pick<ReturnType<typeof useBacklogCommands>, "commit" | "commitPersisted" | "notify">) {
  function changeResourcePriority(id: string, priority: string) {
    try {
      commitPersisted(
        current => updateResourcePriority(current, id, priority),
        `Prioridad de uso cambiada a ${priority}.`
      );
    } catch (error) {
      notify(error instanceof Error ? error.message : "No se pudo guardar la prioridad de uso.");
    }
  }

  function updatePlatforms(platforms: Resource[], channels?: Channel[]) {
    commit(current => {
      const next = replacePlatforms(current, platforms);
      return protectExecutionContexts(channels ? replaceCopyPlatforms(next, channels) : next);
    }, "Recursos guardados y referencias actualizadas.");
  }

  function updateCopyPlatforms(platforms: Channel[]) {
    commit(
      current => protectExecutionContexts(replaceCopyPlatforms(current, platforms)),
      "Canales guardados y modalidades actualizadas.",
      false
    );
  }

  function updateOwnershipCatalog(ownership: string[], rules: OwnershipDisplayRules) {
    commit(
      current => protectExecutionContexts(replaceOwnershipCatalog(current, ownership, rules)),
      "Formas de acceso guardadas; los valores históricos permanecen intactos.",
      false
    );
  }

  return { updatePlatforms, updateCopyPlatforms, updateOwnershipCatalog, changeResourcePriority };
}
