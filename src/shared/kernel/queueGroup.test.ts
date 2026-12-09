import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { moveQueueGroup } from "./queueGroup";
function fixture() {
  const data = createBacklogFixture();
  const g = data.games[1],
    q = data.queue[1];
  data.games = ["a", "b", "c", "d", "e"].map(id => ({ ...g, id, dependencies: [] }));
  data.queue = data.games.map((game, index) => ({
    ...q,
    gameId: game.id,
    position: index + 1,
    state: index === 2 ? "active" : "queued",
    pinned: index === 1,
    pinnedPosition: index === 1 ? 2 : null,
  }));
  return data;
}
describe("organización grupal", () => {
  it("conserva el orden relativo, activos y fijos", () => {
    const data = fixture();
    const before = structuredClone(data);
    const moved = moveQueueGroup(data, ["e", "d", "b", "c"], "start");
    expect(moved.queue.map(i => i.gameId)).toEqual(["d", "b", "c", "e", "a"]);
    expect(data).toEqual(before);
    expect(moved.queue[1]).toBe(data.queue[1]);
    expect(moved.queue[2]).toBe(data.queue[2]);
  });
  it("rechaza una inversión nueva de dependencias", () => {
    const data = fixture();
    data.games[4].dependencies = ["a"];
    expect(moveQueueGroup(data, ["e"], "start")).toBe(data);
  });
});
