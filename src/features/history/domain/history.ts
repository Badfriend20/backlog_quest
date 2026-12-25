import type { Activity, Journey, QuestData } from "../../../shared/kernel/quest";
import { normalize } from "../../../shared/kernel/questSelectors";
import { canonicalActivityStatus } from "../../../shared/vocabulary";
export type HistoryRow = { game: Activity; play: Journey };
export type HistoryFilters = {
  query: string;
  activity: string;
  status: string;
  channel: string;
  device: string;
  from: string;
  to: string;
  group: "month" | "year";
  showPrivate: boolean;
};
export function defaultHistoryFilters(showPrivate = false): HistoryFilters {
  return {
    query: "",
    activity: "",
    status: "",
    channel: "",
    device: "",
    from: "",
    to: "",
    group: "month",
    showPrivate,
  };
}
export function journeyDate(play: Journey) {
  return (play.finishedAt ?? play.startedAt ?? "").slice(0, 10);
}
function inPeriod(date: string, filters: HistoryFilters) {
  return (
    (!filters.from || Boolean(date && date >= filters.from)) &&
    (!filters.to || Boolean(date && date <= filters.to))
  );
}
export function historyGames(data: QuestData, filters: HistoryFilters) {
  return data.games.filter(
    game =>
      (filters.showPrivate || !game.private) && (!filters.activity || game.id === filters.activity)
  );
}
function historical(play: Journey) {
  return !play.execution || ["finished", "completed", "abandoned"].includes(play.execution.state);
}
export function allHistoryRows(data: QuestData, showPrivate: boolean): HistoryRow[] {
  return historyGames(data, defaultHistoryFilters(showPrivate)).flatMap(game =>
    game.playthroughs.filter(historical).map(play => ({ game, play }))
  );
}
export function historyResourceKey(play: Journey) {
  return play.deviceId ? "id:" + play.deviceId : "name:" + play.device;
}
export function filterHistory(data: QuestData, filters: HistoryFilters) {
  return historyGames(data, filters)
    .flatMap(game => game.playthroughs.filter(historical).map(play => ({ game, play })))
    .filter(
      ({ game, play }) =>
        normalize(game.title + " " + (play.contentTitle ?? "") + " " + play.notes).includes(
          normalize(filters.query)
        ) &&
        (!filters.status || canonicalActivityStatus(play.status) === filters.status) &&
        (!filters.channel || play.platform === filters.channel) &&
        (!filters.device || historyResourceKey(play) === filters.device) &&
        inPeriod(journeyDate(play), filters)
    )
    .sort(
      (a, b) =>
        journeyDate(b.play).localeCompare(journeyDate(a.play)) ||
        a.game.title.localeCompare(b.game.title, "es") ||
        a.play.number - b.play.number
    );
}
export function groupHistory(rows: HistoryRow[], group: HistoryFilters["group"]) {
  const groups = new Map<string, HistoryRow[]>();
  for (const row of rows) {
    const key = journeyDate(row.play).slice(0, group === "year" ? 4 : 7) || "Sin fecha";
    const entries = groups.get(key);
    if (entries) entries.push(row);
    else groups.set(key, [row]);
  }
  return [...groups];
}
export function historyStats(
  data: QuestData,
  filters: HistoryFilters,
  rows = filterHistory(data, filters)
) {
  const closed = rows.filter(row =>
    row.play.execution ? historical(row.play) : row.play.finishedAt
  );
  const successful = closed.filter(row =>
    ["Terminado", "Completado"].includes(canonicalActivityStatus(row.play.status))
  );
  const repeated = successful.filter(({ play }) => play.number > 1);
  const sessions = historyGames(data, filters)
    .filter(
      game =>
        !filters.query ||
        normalize(game.title + " " + game.notes).includes(normalize(filters.query))
    )
    .flatMap(game => (game.sessions ?? []).filter(session => inPeriod(session.date, filters)));
  const byResource = new Map<
    string,
    { label: string; closed: number; completed: number; repeated: number }
  >();
  for (const { play } of closed) {
    const key = historyResourceKey(play);
    const entry = byResource.get(key) ?? {
      label: play.device || "Sin recurso",
      closed: 0,
      completed: 0,
      repeated: 0,
    };
    entry.closed++;
    if (["Terminado", "Completado"].includes(canonicalActivityStatus(play.status))) {
      entry.completed++;
      if (play.number > 1) entry.repeated++;
    }
    byResource.set(key, entry);
  }
  return {
    closed: closed.length,
    completed: successful.length,
    repeated: repeated.length,
    sessions,
    minutes: sessions.reduce((sum, item) => sum + item.minutes, 0),
    resources: [...byResource.values()].sort((a, b) => b.closed - a.closed),
  };
}
function csvField(value: unknown) {
  let text = String(value ?? "");
  if (/^\s*[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function historyCsv(rows: HistoryRow[]) {
  const header = [
    "Actividad",
    "ID actividad",
    "Recorrido",
    "ID recorrido",
    "Contenido",
    "Canal histórico",
    "Recurso histórico",
    "Resultado",
    "Inicio",
    "Final",
    "Notas",
  ];
  return (
    "\uFEFF" +
    [
      header,
      ...rows.map(({ game, play }) => [
        game.title,
        game.id,
        play.number,
        play.id,
        play.contentTitle ?? game.contents.find(c => c.id === play.contentId)?.title ?? "",
        play.platform,
        play.device,
        play.status,
        play.startedAt,
        play.finishedAt,
        play.notes,
      ]),
    ]
      .map(line => line.map(csvField).join(","))
      .join("\r\n") +
    "\r\n"
  );
}
