import type { QuestData } from "../../../shared/kernel/quest";
import type { MissionActions } from "../../missions";
import type { useBacklogCommands } from "./useBacklogCommands";
import { transitionExecution } from "./executionCommands";
import { moveQueueToPosition } from "../domain/backlog";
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

  function change(
    id: string,
    action: "pause" | "defer" | "abandon",
    message: string,
    position?: number
  ) {
    try {
      commit(current => {
        const next = transitionExecution(current, id, action);
        const mission = current.missions.find(item => item.id === id);
        if (
          position &&
          mission &&
          !next.missions.some(item => item.gameId === mission.gameId && item.status === "active")
        )
          return moveQueueToPosition(next, mission.gameId, position);
        return next;
      }, message);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "No se pudo cambiar el recorrido.");
    }
  }
  return {
    ...navigation,
    onDefer: id => change(id, "defer", "Recorrido aplazado.", data.preferences.deferPosition),
    onPause: id => change(id, "pause", "Recorrido pausado; conserva su lugar en la lista."),
    onSendEnd: id => {
      if (destructiveAllowed("¿Enviar este recorrido al final de la lista?"))
        change(id, "defer", "Recorrido enviado al final.", data.queue.length);
    },
    onAbandon: id => {
      if (destructiveAllowed("¿Abandonar este recorrido? El progreso seguirá en el historial."))
        change(id, "abandon", "Recorrido cerrado.", data.queue.length);
    },
    onChangePriority: (gameId: string, priority: string) =>
      commit(
        current => updateActivityPriority(current, gameId, priority),
        `Prioridad de ${data.games.find(game => game.id === gameId)?.title ?? "la actividad"} cambiada a ${priority}.`
      ),
  };
}
