import type { QuestData } from "../../../shared/kernel/quest";
import type { Journey } from "../../../shared/kernel/journeyModel";
import { projectPlay, missionProjection, projectAgenda } from "../application/executionProjection";
import { isClosed, validateAgenda, requireRule } from "../domain/model/rules";

interface ExecutionEntry {
  activityId: string;
  execution: Journey;
  missionId?: string;
}
type ExecutionDocument = Omit<QuestData, "schemaVersion"> & {
  schemaVersion: 2 | 3;
  executions?: ExecutionEntry[];
};

/** The branch's transition envelope: managed executions are stored once, without their
 * playthrough/mission/agenda mirrors. Unconverted legacy records remain untouched until cutover. */
export function encodeExecutionDocument(data: QuestData): ExecutionDocument {
  const executions: ExecutionEntry[] = [];
  for (const game of data.games) {
    for (const play of game.playthroughs) {
      if (!play.execution) continue;
      const mission = data.missions.find(
        item => item.gameId === game.id && item.playthroughId === play.id
      );
      executions.push({ activityId: game.id, execution: play.execution, missionId: mission?.id });
    }
  }
  if (!executions.length) return data;
  const missionIds = new Set(executions.map(item => item.missionId).filter(Boolean));
  return {
    ...data,
    schemaVersion: 3,
    executions,
    games: data.games.map(game => ({
      ...game,
      playthroughs: game.playthroughs.filter(item => !item.execution),
    })),
    missions: data.missions.filter(item => !missionIds.has(item.id)),
    scheduleRules: data.scheduleRules.filter(item => !missionIds.has(item.missionId)),
    scheduleOverrides: data.scheduleOverrides.filter(item => !missionIds.has(item.missionId)),
  };
}

export function serializeExecutionDocument(data: QuestData, indent?: number) {
  return JSON.stringify(encodeExecutionDocument(data), null, indent);
}

export function restoreExecutionDocument(data: QuestData, entries: unknown): QuestData {
  if (entries === undefined) return data;
  requireRule(Array.isArray(entries), "invalid", "Documento de recorridos inválido.");
  let next = data;
  for (const entry of entries as ExecutionEntry[]) {
    const game = next.games.find(item => item.id === entry.activityId);
    const execution = entry.execution;
    requireRule(
      game &&
        execution &&
        typeof execution.id === "string" &&
        execution.id &&
        ["planned", "active", "paused", "deferred", "finished", "completed", "abandoned"].includes(
          execution.state
        ) &&
        execution.context &&
        execution.scope &&
        Array.isArray(execution.previousContexts),
      "invalid",
      "Recorrido guardado inválido."
    );
    requireRule(
      !next.games.some(item => item.playthroughs.some(play => play.id === execution.id)),
      "conflict",
      "Identidad de recorrido duplicada."
    );
    requireRule(
      !entry.missionId || !next.missions.some(item => item.id === entry.missionId),
      "conflict",
      "Identidad de misión duplicada."
    );
    requireRule(
      entry.missionId || isClosed(execution),
      "invalid",
      "Falta la identidad de una ejecución abierta."
    );
    validateAgenda(execution.agenda);
    const play = projectPlay(next, game, execution);
    next = {
      ...next,
      games: next.games.map(item =>
        item.id === game.id ? { ...item, playthroughs: [...item.playthroughs, play] } : item
      ),
    };
    if (entry.missionId) {
      const mission = missionProjection(game, play, execution, entry.missionId);
      next = {
        ...next,
        ...projectAgenda(next, execution, mission),
        missions: [...next.missions, mission],
      };
    }
  }
  return next;
}
