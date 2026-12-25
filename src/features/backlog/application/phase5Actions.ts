import type { AppView, QuestData, QueueFilters } from "../../../shared/kernel/quest";
import {
  applyCalendarChange,
  removeCalendarChange,
  type CalendarChange,
} from "../../../shared/kernel/calendarOverrides";
import { moveQueueGroup } from "../../../shared/kernel/queueGroup";
import { openFilteredCollection } from "../../../shared/ui";
import { updateExecutionAgendas } from "./executionModel";
import { updatePreferences } from "../domain/backlog";
import type { useBacklogCommands } from "./useBacklogCommands";
export function phase5Actions(
  commands: ReturnType<typeof useBacklogCommands>,
  changeView: (view: AppView) => void
) {
  function persistAgenda(next: QuestData, message: string): string | undefined {
    try {
      commands.commitPersisted(() => updateExecutionAgendas(next), message);
    } catch (error) {
      return error instanceof Error ? error.message : "No se pudo guardar el calendario.";
    }
  }

  return {
    onOpenCollection(filter: { channel?: string; resource?: string }) {
      openFilteredCollection(filter);
      changeView("library");
    },
    onQueueFiltersChange(queueFilters: QueueFilters) {
      commands.update(current => updatePreferences(current, { queueFilters }));
    },
    onCalendarChange(change: CalendarChange): string | undefined {
      const result = applyCalendarChange(commands.data, change);
      if (result.error) return result.error;
      return persistAgenda(result.data, "Excepción de calendario guardada.");
    },
    onRemoveCalendarChange(id: string): string | undefined {
      const next = removeCalendarChange(commands.data, id);
      if (next === commands.data)
        return "No se puede restaurar: revisa si la franja original está ocupada.";
      return persistAgenda(next, "Excepción eliminada.");
    },
    onGroupMove(ids: string[], target: "start" | "end") {
      const next = moveQueueGroup(commands.data, ids, target);
      if (next === commands.data) {
        commands.notify("Sin cambios: revisa dependencias y posiciones protegidas.");
        return;
      }
      commands.commit(() => next, "Grupo reorganizado.");
    },
  };
}
