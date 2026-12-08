import type { Activity, QuestData } from "./quest";
import { normalize } from "./questSelectors";
export function visibleActivity(game: Activity, showPrivate: boolean) {
  return showPrivate || !game.private;
}
export function visibleActivityLog(data: QuestData) {
  if (!data.preferences.hidePrivateByDefault) return data.activityLog;
  const hidden = data.games.filter(game => game.private);
  const hiddenIds = new Set(hidden.map(game => game.id));
  const hiddenMissions = new Set(data.missions.filter(m => hiddenIds.has(m.gameId)).map(m => m.id));
  const hiddenTitles = hidden.map(game => normalize(game.title)).filter(Boolean);
  return data.activityLog.filter(
    item =>
      !hiddenIds.has(item.gameId ?? "") &&
      !hiddenMissions.has(item.missionId ?? "") &&
      !hiddenTitles.some(title => normalize(item.description).includes(title))
  );
}
export function dependencyLabel(game: Activity | undefined, showPrivate: boolean) {
  if (!game) return "Dependencia no disponible";
  return visibleActivity(game, showPrivate) ? game.title : "Dependencia privada";
}
