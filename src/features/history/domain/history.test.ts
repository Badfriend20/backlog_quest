import { describe, it, expect } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import {
  defaultHistoryFilters,
  filterHistory,
  groupHistory,
  historyStats,
  historyCsv,
  historyResourceKey,
} from "./history";
function fixture() {
  const data = createBacklogFixture();
  const [one, two] = data.games;
  const first = one.playthroughs[0];
  one.playthroughs = [
    {
      ...first,
      finishedAt: "2025-12-31",
      status: "Terminado",
      platform: "Canal anterior",
      device: "Recurso anterior",
      notes: '=1+1, "texto"\nsegunda línea',
    },
    { ...first, id: "second", number: 2, finishedAt: "2026-01-15", status: "Completado" },
    { ...first, id: "third", number: 3, finishedAt: "2026-02-01", status: "Abandonado" },
  ];
  one.playthroughs = one.playthroughs.map((play, index) => ({
    ...play,
    execution: {
      id: play.id,
      ordinal: play.number,
      state: (["finished", "completed", "abandoned"] as const)[index],
      scope: { kind: "content", contentId: "main-campaign" },
      context: { accessId: play.copyId, resourceId: play.deviceId },
      previousContexts: [],
      endedOn: play.finishedAt!,
      completion: index === 2 ? "none" : "activity",
      snapshot: {
        scopeTitle: "Campaña principal",
        channelName: play.platform,
        resourceName: play.device,
      },
    },
  }));
  one.sessions = [
    { id: "s1", date: "2026-01-02", minutes: 35, notes: "" },
    { id: "s2", date: "2025-12-31", minutes: 90, notes: "" },
  ];
  one.progress.completions = 99;
  two.private = true;
  two.title = "Dato privado";
  two.playthroughs = [
    {
      ...one.playthroughs[0],
      id: "private",
      finishedAt: "2026-01-12",
      status: "Terminado",
      execution: {
        id: "private",
        ordinal: 1,
        state: "finished",
        scope: { kind: "activity" },
        context: {},
        previousContexts: [],
        endedOn: "2026-01-12",
        completion: "activity",
        snapshot: { scopeTitle: "Dato privado" },
      },
    },
  ];
  two.sessions = [{ id: "p", date: "2026-01-12", minutes: 500, notes: "" }];
  return data;
}
describe("historial por periodos", () => {
  it("filtra por fechas inclusivas, actividad, resultado y nombres históricos", () => {
    const data = fixture();
    const filters = {
      ...defaultHistoryFilters(),
      from: "2026-01-01",
      to: "2026-01-31",
      activity: data.games[0].id,
      status: "Completado",
    };
    expect(filterHistory(data, filters).map(r => r.play.id)).toEqual(["second"]);
    const old = filterHistory(data, {
      ...defaultHistoryFilters(),
      channel: "Canal anterior",
      device: historyResourceKey(data.games[0].playthroughs[0]),
    });
    expect(old).toHaveLength(1);
    expect(old[0].play.device).toBe("Recurso anterior");
  });
  it("agrupa por mes y año y cuenta solo éxitos reales dentro del rango", () => {
    const data = fixture();
    const filters = { ...defaultHistoryFilters(), from: "2026-01-01", to: "2026-12-31" };
    const rows = filterHistory(data, filters);
    expect(groupHistory(rows, "month").map(g => g[0])).toEqual(["2026-02", "2026-01"]);
    expect(groupHistory(rows, "year")[0][1]).toHaveLength(2);
    expect(historyStats(data, filters)).toMatchObject({
      closed: 2,
      completed: 1,
      repeated: 1,
      minutes: 35,
    });
    expect(historyStats(data, filters).resources[0]).toMatchObject({
      closed: 2,
      completed: 1,
      repeated: 1,
    });
  });
  it("exporta UTF-8, comillas, saltos de línea y neutraliza fórmulas sin exportar privados", () => {
    const data = fixture();
    const csv = historyCsv(filterHistory(data, defaultHistoryFilters()));
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Canal anterior");
    expect(csv).toContain("Recurso anterior");
    expect(csv).toContain('"\'=1+1, ""texto""\nsegunda línea"');
    expect(csv).not.toContain("Dato privado");
    expect(filterHistory(data, defaultHistoryFilters(true))).toHaveLength(4);
  });
});
