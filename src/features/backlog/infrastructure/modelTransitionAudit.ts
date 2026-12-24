import type { Activity, QuestData } from "../../../shared/kernel/quest";

/**
 * One-time assessment of the deployed document before a future schema cutover.
 * Does not normalize, convert, mutate or choose between conflicting historical facts.
 * Retire this assessment when the transition is complete.
 */
export type TransitionIssueCode =
  | "mission-without-activity"
  | "mission-without-journey"
  | "mission-journey-disagreement"
  | "multiple-missions-for-journey"
  | "detached-history"
  | "unmapped-live-relation"
  | "historical-counters"
  | "journey-number"
  | "execution-without-start"
  | "status-without-journey"
  | "legacy-continuity";

export interface TransitionIssue {
  code: TransitionIssueCode;
  activityId: string;
  recordId?: string;
  fields: string[];
  severity: "review" | "blocking";
}

function completionCount(activity: Activity): number {
  return activity.playthroughs.filter(
    play =>
      ["Terminado", "Completado"].includes(play.status) &&
      ["campaign", "replay"].includes(
        play.contentType ??
          activity.contents.find(content => content.id === play.contentId)?.type ??
          ""
      )
  ).length;
}

export function assessTransition(data: QuestData): TransitionIssue[] {
  const issues: TransitionIssue[] = [];
  const report = (
    code: TransitionIssueCode,
    activityId: string,
    fields: string[],
    severity: TransitionIssue["severity"],
    recordId?: string
  ) => issues.push({ code, activityId, recordId, fields, severity });
  for (const activity of data.games) {
    assessActivity(activity, report);
    assessJourneys(data, activity, report);
    assessMissions(data, activity, report);
  }
  for (const mission of data.missions) {
    if (!data.games.some(game => game.id === mission.gameId))
      report("mission-without-activity", mission.gameId, ["gameId"], "blocking", mission.id);
  }
  return issues;
}

type Mission = QuestData["missions"][number];
type Playthrough = Activity["playthroughs"][number];
type Report = (
  code: TransitionIssueCode,
  activityId: string,
  fields: string[],
  severity: TransitionIssue["severity"],
  recordId?: string
) => unknown;
function assessActivity(activity: Activity, report: Report) {
  const counted = completionCount(activity);
  if (
    activity.progress.completions !== counted ||
    activity.progress.replays !== Math.max(0, activity.progress.completions - 1)
  )
    report("historical-counters", activity.id, ["completions", "replays"], "review");
  if (
    !activity.playthroughs.length &&
    [
      "En curso",
      "Jugando",
      "Pausado",
      "Repitiendo",
      "Rejugando",
      "Terminado",
      "Completado",
      "Abandonado",
    ].includes(activity.status)
  )
    report("status-without-journey", activity.id, ["status"], "review");
  for (const access of activity.copies) {
    if (access.crossCopyProgress !== "unknown")
      report("legacy-continuity", activity.id, ["crossCopyProgress"], "review", access.id);
  }
}
function assessJourneys(data: QuestData, activity: Activity, report: Report) {
  const numbers = new Set<number>();
  for (const play of activity.playthroughs) {
    const terminal = ["Terminado", "Completado", "Abandonado"].includes(play.status);
    if (!Number.isInteger(play.number) || play.number < 1 || numbers.has(play.number))
      report("journey-number", activity.id, ["number"], "review", play.id);
    numbers.add(play.number);
    const missing = missingRelations(data, activity, play);
    if (missing.length)
      report(
        terminal ? "detached-history" : "unmapped-live-relation",
        activity.id,
        missing,
        terminal ? "review" : "blocking",
        play.id
      );
    if (!terminal && play.status !== "Pendiente" && !play.startedAt)
      report("execution-without-start", activity.id, ["startedAt"], "blocking", play.id);
  }
}

function missingRelations(data: QuestData, activity: Activity, play: Playthrough) {
  return [
    !activity.contents.some(content => content.id === play.contentId) ? "contentId" : "",
    !activity.copies.some(copy => copy.id === play.copyId) ? "copyId" : "",
    play.deviceId && !data.platforms.some(resource => resource.id === play.deviceId)
      ? "deviceId"
      : "",
  ].filter(Boolean);
}

function assessMissions(data: QuestData, activity: Activity, report: Report) {
  const missions = data.missions.filter(mission => mission.gameId === activity.id);
  const visited = new Set<string>();
  for (const mission of missions) {
    const terminal = mission.status === "finished" || mission.status === "abandoned";
    const play = activity.playthroughs.find(item => item.id === mission.playthroughId);
    if (!play) {
      report(
        "mission-without-journey",
        activity.id,
        ["playthroughId"],
        terminal ? "review" : "blocking",
        mission.id
      );
      continue;
    }
    if (visited.has(play.id))
      report(
        "multiple-missions-for-journey",
        activity.id,
        ["playthroughId"],
        "blocking",
        mission.id
      );
    visited.add(play.id);
    const fields = disagreementFields(mission, play);
    if (fields.length)
      report(
        "mission-journey-disagreement",
        activity.id,
        fields,
        terminal ? "review" : "blocking",
        mission.id
      );
  }
}

function disagreementFields(mission: Mission, play: Playthrough) {
  return [
    (mission.contentId || undefined) !== play.contentId ? "contentId" : "",
    (mission.copyId || undefined) !== play.copyId ? "copyId" : "",
    mission.activeDeviceId !== play.deviceId ? "deviceId" : "",
    mission.startedAt !== play.startedAt ? "startedAt" : "",
    mission.finishedAt !== play.finishedAt ? "finishedAt" : "",
    statusDisagrees(mission, play) ? "status" : "",
  ].filter(Boolean);
}

function statusDisagrees(mission: Mission, play: Playthrough) {
  if (mission.status === "active")
    return ![
      "En curso",
      "Jugando",
      "Repitiendo",
      "Rejugando",
      "En curso secundario",
      "Jugando secundario",
    ].includes(play.status);
  if (["paused", "deferred"].includes(mission.status)) return play.status !== "Pausado";
  if (mission.status === "finished") return !["Terminado", "Completado"].includes(play.status);
  return mission.status === "abandoned" && play.status !== "Abandonado";
}
