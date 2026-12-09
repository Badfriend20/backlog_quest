import type { Activity, QuestData } from "./quest";
export interface IntegrityIssue {
  severity: "error" | "warning";
  path: string;
  message: string;
}
type Report = (severity: IntegrityIssue["severity"], path: string, message: string) => void;
function ids(values: { id: string }[], path: string, report: Report) {
  const seen = new Set<string>();
  for (const item of values) {
    if (!item.id || seen.has(item.id))
      report("error", path, "Identificador vacío o duplicado: " + item.id);
    seen.add(item.id);
  }
  return seen;
}
function reference(
  value: string | null | undefined,
  allowed: Set<string>,
  path: string,
  report: Report,
  severity: IntegrityIssue["severity"] = "error"
) {
  if (value && !allowed.has(value)) report(severity, path, "Referencia inexistente: " + value);
}
function inspectCopies(
  data: QuestData,
  game: Activity,
  report: Report,
  resources: Set<string>,
  channels: Set<string>
) {
  const path = "games." + game.id;
  for (const copy of game.copies) {
    reference(copy.platformId, channels, path + ".copies." + copy.id, report);
    for (const resource of copy.deviceIds ?? [])
      reference(resource, resources, path + ".copies." + copy.id, report);
    const channel = data.catalogs.platforms.find(item => item.id === copy.platformId);
    if (channel?.compatibleResourceIds !== undefined) {
      for (const resource of copy.deviceIds ?? [])
        if (!channel.compatibleResourceIds?.includes(resource))
          report("warning", path + ".copies." + copy.id, "Recurso no compatible: " + resource);
    }
  }
}
function inspectActivities(
  data: QuestData,
  report: Report,
  resources: Set<string>,
  channels: Set<string>,
  games: Set<string>
) {
  ids(
    data.games.flatMap(game => game.copies),
    "games.copies",
    report
  );
  ids(
    data.games.flatMap(game => game.playthroughs),
    "games.playthroughs",
    report
  );
  for (const game of data.games) {
    const path = "games." + game.id;
    const contents = ids(game.contents, path + ".contents", report);
    const copies = new Set(game.copies.map(copy => copy.id));
    for (const dep of game.dependencies) reference(dep, games, path + ".dependencies", report);
    if (game.dependencies.includes(game.id))
      report("error", path + ".dependencies", "Dependencia de sí misma.");
    inspectCopies(data, game, report, resources, channels);
    for (const play of game.playthroughs) {
      reference(play.copyId, copies, path + ".playthroughs." + play.id, report, "warning");
      reference(play.contentId, contents, path + ".playthroughs." + play.id, report, "warning");
      reference(play.deviceId, resources, path + ".playthroughs." + play.id, report, "warning");
    }
    ids(game.sessions ?? [], path + ".sessions", report);
    ids(game.goals ?? [], path + ".goals", report);
    ids(game.customFields ?? [], path + ".customFields", report);
  }
}
function inspectQueue(data: QuestData, report: Report, games: Set<string>, resources: Set<string>) {
  const seen = new Set<string>();
  const positions = new Set<number>();
  for (const item of data.queue) {
    const path = "queue." + item.gameId;
    if (seen.has(item.gameId)) report("error", path, "Actividad repetida en la lista.");
    if (positions.has(item.position) || !Number.isInteger(item.position) || item.position < 1)
      report("error", path, "Posición inválida o duplicada.");
    seen.add(item.gameId);
    positions.add(item.position);
    reference(item.gameId, games, path, report);
    const game = data.games.find(entry => entry.id === item.gameId);
    reference(
      item.preferredCopyId,
      new Set(game?.copies.map(copy => copy.id)),
      path + ".preferredCopyId",
      report,
      "warning"
    );
    reference(item.preferredDeviceId, resources, path + ".preferredDeviceId", report, "warning");
  }
}
function inspectMissions(
  data: QuestData,
  report: Report,
  games: Set<string>,
  resources: Set<string>
) {
  const missions = ids(data.missions, "missions", report);
  const rules = ids(data.scheduleRules, "scheduleRules", report);
  for (const mission of data.missions) {
    const path = "missions." + mission.id;
    const game = data.games.find(item => item.id === mission.gameId);
    reference(mission.gameId, games, path, report);
    reference(
      mission.copyId,
      new Set(game?.copies.map(item => item.id)),
      path + ".copyId",
      report,
      "warning"
    );
    reference(
      mission.contentId,
      new Set(game?.contents.map(item => item.id)),
      path + ".contentId",
      report,
      "warning"
    );
    reference(
      mission.playthroughId,
      new Set(game?.playthroughs.map(item => item.id)),
      path + ".playthroughId",
      report,
      "warning"
    );
    reference(mission.activeDeviceId, resources, path + ".activeDeviceId", report, "warning");
    reference(mission.scheduleRuleId, rules, path + ".scheduleRuleId", report, "warning");
  }
  for (const rule of data.scheduleRules)
    reference(rule.missionId, missions, "scheduleRules." + rule.id, report);
  for (const item of data.scheduleOverrides)
    reference(item.missionId, missions, "scheduleOverrides." + item.id, report, "warning");
}
export function inspectIntegrity(data: QuestData): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];
  const report: Report = (severity, path, message) => issues.push({ severity, path, message });
  const games = ids(data.games, "games", report);
  const resources = ids(data.platforms, "platforms", report);
  const channels = ids(data.catalogs.platforms, "catalogs.platforms", report);
  for (const channel of data.catalogs.platforms)
    for (const resource of channel.compatibleResourceIds ?? [])
      reference(resource, resources, "catalogs.platforms." + channel.id, report);
  inspectActivities(data, report, resources, channels, games);
  inspectQueue(data, report, games, resources);
  inspectMissions(data, report, games, resources);
  return issues;
}
