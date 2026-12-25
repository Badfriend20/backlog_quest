import type { Channel, Resource, OwnershipDisplayRules } from "../../../shared/kernel/quest";
import { protectExecutionContexts } from "./executionModel";
import type { useBacklogCommands } from "./useBacklogCommands";
import {
  replaceCopyPlatforms,
  replaceOwnershipCatalog,
  replacePlatforms,
} from "./backlogMutations";

export function createCatalogCommands(commit: ReturnType<typeof useBacklogCommands>["commit"]) {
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

  return { updatePlatforms, updateCopyPlatforms, updateOwnershipCatalog };
}
