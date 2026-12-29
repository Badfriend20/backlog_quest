import { describe, expect, it } from "vitest";
import { historyRows, realSessions, untrackedHistory } from "./history";
import { estimateTotals } from "./agenda";
import { newSpace } from "../application/commands";
import type { Activity } from "./model";
const a: Activity = {
  id: "a",
  title: "Juego Ágata",
  priority: "normal",
  availability: "unrestricted",
  parts: [],
  accesses: [],
  historicalFacts: { untrackedCompletions: 2 },
  executions: [
    {
      id: "r",
      state: "closed",
      scope: { kind: "activity" },
      context: { resourceId: "new" },
      result: { outcome: "finished", credit: "activity" },
      closedOn: "2026-10-01",
      snapshot: {
        activityTitle: "Título anterior",
        platformName: "Tienda A",
        resourceName: "Equipo B",
      },
      previousContexts: [
        {
          context: { resourceId: "old" },
          snapshot: {
            activityTitle: "Título anterior",
            platformName: "Tienda P",
            resourceName: "Equipo A",
          },
        },
      ],
    },
    {
      id: "unknown",
      state: "closed",
      scope: { kind: "activity" },
      context: {},
      result: { outcome: "abandoned", credit: "none" },
      snapshot: { activityTitle: "Sin fecha" },
      previousContexts: [],
    },
  ],
  sessions: [
    {
      id: "s1",
      executionId: "r",
      on: "2026-10-01",
      minutes: 45,
      snapshot: {
        activityTitle: "Título anterior",
        resourceName: "Equipo A",
        platformName: "Tienda P",
      },
      context: { resourceId: "old" },
    },
    {
      id: "s2",
      on: "2026-10-01",
      snapshot: { activityTitle: "Título anterior", resourceName: "Equipo B" },
      context: { resourceId: "new" },
    },
    { id: "s3", minutes: 30 },
  ],
};
describe("B6 history and agenda read models", () => {
  it("filters by historical snapshots from a single segment, not current names or fabricated dates", () => {
    expect(
      historyRows([a], {
        query: "agata",
        platform: "Tienda P",
        resource: "Equipo A",
        dateFrom: "2026-10-01",
      }).map(x => x.run.id)
    ).toEqual(["r"]);
    expect(historyRows([a], { platform: "Tienda P", resource: "Equipo B" })).toEqual([]);
    expect(historyRows([a], { dateFrom: "2026-01-01", outcome: "abandoned" })).toEqual([]);
    expect(historyRows([a], { outcome: "abandoned" }).map(x => x.run.id)).toEqual(["unknown"]);
    expect(untrackedHistory([a], { query: "agata" })).toEqual([a]);
    expect(untrackedHistory([a], { resource: "Equipo A" })).toEqual([]);
  });
  it("totals actual sessions independently, retains unknown durations and dates", () => {
    const s = newSpace("Prueba", "generic");
    expect(realSessions(s, [a], { dateFrom: "2026-10-01" })).toEqual([
      {
        key: "id:old",
        labels: ["Equipo A"],
        name: "Equipo A",
        minutes: 45,
        sessions: 1,
        unknown: 0,
      },
      {
        key: "id:new",
        labels: ["Equipo B"],
        name: "Equipo B",
        minutes: 0,
        sessions: 1,
        unknown: 1,
      },
    ]);
    expect(realSessions(s, [a], { outcome: "finished" })).toHaveLength(1);
    const same = structuredClone(a);
    same.sessions[1].snapshot!.resourceName = "Equipo A";
    expect(realSessions(s, [same], {}).filter(x => x.name === "Equipo A")).toHaveLength(2);
    const partOnly = {
      ...a,
      historicalFacts: undefined,
      parts: [{ id: "p", title: "Parte", historicalFacts: { untrackedCompletions: 1 } }],
    };
    expect(untrackedHistory([partOnly], { query: "parte" })).toEqual([partOnly]);
    expect(
      estimateTotals([
        { estimate: { minMinutes: 20, maxMinutes: 40 } },
        {},
        { estimate: { minMinutes: 10, maxMinutes: 15 } },
      ])
    ).toEqual({ min: 30, max: 55, estimated: 2, unknown: 1 });
  });
});
