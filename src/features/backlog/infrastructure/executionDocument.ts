import type { QuestData } from "../../../shared/kernel/quest";
import type { StoredActivity } from "../../../shared/kernel/spaceRecords";
import { projectPlay, missionProjection, projectAgenda } from "../application/executionProjection";
import { isClosed } from "../domain/model/rules";

/** Journeys own identities, agenda and history. Missions and history cards are only read projections. */
export function restoreExecutionDocument(data: QuestData, activities: StoredActivity[]): QuestData {
  let next = data;
  for (const stored of activities) {
    const game = next.games.find(item => item.id === stored.id)!;
    const plays = stored.journeys.map(journey => projectPlay(next, game, journey));
    next = {
      ...next,
      games: next.games.map(item =>
        item.id === game.id ? { ...item, playthroughs: plays } : item
      ),
    };
    for (const play of plays) {
      const journey = play.execution!;
      if (isClosed(journey)) continue;
      const mission = missionProjection(game, play, journey, journey.id);
      next = {
        ...next,
        ...projectAgenda(next, journey, mission),
        missions: [...next.missions, mission],
      };
    }
  }
  return next;
}
