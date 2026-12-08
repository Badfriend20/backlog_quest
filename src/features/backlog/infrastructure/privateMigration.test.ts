import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { normalizeBacklog } from "./migration";
import { inspectIntegrity } from "../../../shared/kernel/integrity";

describe("migración de ida y vuelta", () => {
  it("conserva identificadores y relaciones de un respaldo completo", () => {
    const raw = createBacklogFixture();
    const migrated = normalizeBacklog(raw);
    expect(migrated.games.map(game => game.id)).toEqual(raw.games.map(game => game.id));
    expect(migrated.games.flatMap(game => game.copies.map(copy => copy.id))).toEqual(
      raw.games.flatMap(game => game.copies.map(copy => copy.id))
    );
    expect(migrated.games.flatMap(game => game.playthroughs.map(play => play.id))).toEqual(
      raw.games.flatMap(game => game.playthroughs.map(play => play.id))
    );
    expect(migrated.missions.map(item => item.id)).toEqual(raw.missions.map(item => item.id));
    expect(migrated.queue.map(item => [item.gameId, item.position])).toEqual(
      [...raw.queue]
        .sort((a, b) => a.position - b.position)
        .map(item => [item.gameId, item.position])
    );
    expect(inspectIntegrity(migrated).filter(issue => issue.severity === "error")).toEqual([]);
    expect(JSON.parse(JSON.stringify(normalizeBacklog(migrated)))).toEqual(
      JSON.parse(JSON.stringify(migrated))
    );
  });
});
