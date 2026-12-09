import type { QuestData } from "../../../shared/kernel/quest";
import type { MissionActions } from "../../missions";
import type { useBacklogCommands } from "./useBacklogCommands";
import { abandonMission, deferMission, pauseMission, sendMissionToEnd } from "../domain/backlog";
import { updateActivityPriority } from "./backlogMutations";

type NavigationActions = Pick<
  MissionActions,
  | "onEditGame"
  | "onFinish"
  | "onEditMission"
  | "onAddCopyForMission"
  | "onAddPlaythroughForMission"
  | "onManageContentsForMission"
>;

export function createMissionActions(
  data: QuestData,
  commit: ReturnType<typeof useBacklogCommands>["commit"],
  navigation: NavigationActions
): MissionActions {
  function destructiveAllowed(message: string): boolean {
    return !data.preferences.confirmDestructiveActions || window.confirm(message);
  }

  return {
    ...navigation,
    onDefer: (missionId: string) =>
      commit(
        current => deferMission(current, missionId),
        `Misión aplazada a la posición ${data.preferences.deferPosition}.`
      ),
    onPause: (missionId: string) =>
      commit(
        current => pauseMission(current, missionId),
        "Misión pausada; conserva su lugar en la lista."
      ),
    onSendEnd: (missionId: string) => {
      if (!destructiveAllowed("¿Enviar esta misión al final de la lista?")) return;
      commit(
        current => sendMissionToEnd(current, missionId),
        "Misión enviada al final de la lista."
      );
    },
    onAbandon: (missionId: string) => {
      if (!destructiveAllowed("¿Abandonar este recorrido? El progreso seguirá en el historial."))
        return;
      commit(current => abandonMission(current, missionId), "Misión abandonada y archivada.");
    },
    onChangePriority: (gameId: string, priority: string) =>
      commit(
        current => updateActivityPriority(current, gameId, priority),
        `Prioridad de ${data.games.find(game => game.id === gameId)?.title ?? "la actividad"} cambiada a ${priority}.`
      ),
  };
}
