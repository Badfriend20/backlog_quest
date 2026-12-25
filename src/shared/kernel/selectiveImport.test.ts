import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { clearWorkspaceTracking } from "./workspaces";
import { mergeSelectedActivities } from "./selectiveImport";
describe("importación selectiva", () => {
  it("conserva la colección de destino y no importa misiones", () => {
    const incoming = createBacklogFixture();
    const current = clearWorkspaceTracking(incoming, "Otro");
    const game = incoming.games[1];
    const result = mergeSelectedActivities(current, incoming, [game.id]);
    expect(result.games).toEqual([game]);
    expect(result.missions).toEqual([]);
    expect(result.queue[0].gameId).toBe(game.id);
    expect(current.games).toEqual([]);
  });
  it("rechaza colisiones y misiones activas", () => {
    const incoming = createBacklogFixture();
    expect(() => mergeSelectedActivities(incoming, incoming, [incoming.games[1].id])).toThrow();
    expect(() =>
      mergeSelectedActivities(clearWorkspaceTracking(incoming, "Otro"), incoming, [
        incoming.games[0].id,
      ])
    ).toThrow();
  });
});
