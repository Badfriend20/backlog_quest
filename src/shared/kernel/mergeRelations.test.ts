import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { mergeRelationAdditions } from "./mergeRelations";
describe("fusión de relaciones", () => {
  it("agrega modalidades y recorridos cerrados sin reemplazar existentes", () => {
    const data = createBacklogFixture();
    const game = data.games[0];
    const source = structuredClone(game);
    source.copies.push({ ...source.copies[0], id: "new-copy" });
    source.playthroughs.push({
      ...source.playthroughs[0],
      id: "new-play",
      copyId: "new-copy",
      finishedAt: "2026-12-01",
      status: "Terminado",
    });
    const patch = mergeRelationAdditions(data, game, source, {
      contents: true,
      copies: true,
      playthroughs: true,
    });
    expect(patch.copies?.at(-1)?.id).toBe("new-copy");
    expect(patch.playthroughs?.at(-1)?.copyId).toBe("new-copy");
    expect(patch.copies?.[0]).toBe(game.copies[0]);
  });
  it("rechaza recorridos activos", () => {
    const data = createBacklogFixture();
    const game = data.games[0];
    const source = structuredClone(game);
    source.playthroughs.push({
      ...source.playthroughs[0],
      id: "active-new",
      finishedAt: null,
      status: "En curso",
    });
    expect(() =>
      mergeRelationAdditions(data, game, source, {
        contents: false,
        copies: false,
        playthroughs: true,
      })
    ).toThrow();
  });
});
