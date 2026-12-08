import type { QuestData } from "../../../shared/kernel/quest";
export function visibleCatalogGames(data: QuestData) {
  return data.games.filter(game => !game.private || !data.preferences.hidePrivateByDefault);
}
export function lastCatalogUse(
  data: QuestData,
  kind: "channel" | "resource",
  id: string,
  name: string
): string | null {
  const games = visibleCatalogGames(data);
  const dates = games.flatMap(game =>
    game.playthroughs
      .filter(play => {
        if (kind === "resource")
          return play.deviceId === id || (!play.deviceId && play.device === name);
        const copy = game.copies.find(item => item.id === play.copyId);
        return copy?.platformId === id || (!copy && play.platform === name);
      })
      .map(play => play.finishedAt ?? play.startedAt)
      .filter((date): date is string => Boolean(date))
  );
  for (const mission of data.missions) {
    const game = games.find(g => g.id === mission.gameId);
    if (!game) continue;
    const copy = game.copies.find(c => c.id === mission.copyId);
    if (kind === "resource" ? mission.activeDeviceId === id : copy?.platformId === id)
      dates.push(mission.finishedAt ?? mission.startedAt);
  }
  return dates.sort().at(-1) ?? null;
}
