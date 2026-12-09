import { describe, it, expect } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { visibleActivityLog, dependencyLabel } from "./privacy";
const date = "2026-01-01";
describe("privacidad de referencias", () => {
  it("oculta eventos por actividad, misión o texto heredado", () => {
    const data = createBacklogFixture();
    const game = data.games[0];
    game.private = true;
    data.activityLog = [
      { id: "a", type: "test", gameId: game.id, missionId: null, at: date, description: "privado" },
      {
        id: "b",
        type: "test",
        gameId: null,
        missionId: data.missions[0].id,
        at: date,
        description: "privado",
      },
      { id: "c", type: "test", gameId: null, missionId: null, at: date, description: game.title },
      {
        id: "d",
        type: "test",
        gameId: data.games[1].id,
        missionId: null,
        at: date,
        description: "visible",
      },
    ];
    expect(visibleActivityLog(data).map(x => x.id)).toEqual(["d"]);
    expect(dependencyLabel(game, false)).toBe("Dependencia privada");
    data.preferences.hidePrivateByDefault = false;
    expect(visibleActivityLog(data)).toHaveLength(4);
    expect(dependencyLabel(game, true)).toBe(game.title);
  });
});
