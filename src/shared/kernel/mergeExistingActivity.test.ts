import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { mergeExistingActivity } from "./mergeExistingActivity";
describe("fusión por campo", () => {
  it("combina metadatos elegidos sin alterar relaciones ni historial", () => {
    const current = createBacklogFixture();
    const incoming = structuredClone(current);
    const id = current.games[0].id;
    current.games[0].goals = [{ id: "same", title: "Local", done: true }];
    incoming.games[0].goals = [
      { id: "same", title: "Remoto", done: false },
      { id: "new", title: "Nuevo", done: false },
    ];
    incoming.games[0].notes = "Nueva nota";
    const merged = mergeExistingActivity(current, incoming, id, {
      notes: "incoming",
      goals: "append",
    });
    expect(merged.games[0].notes).toBe("Nueva nota");
    expect(merged.games[0].goals?.map(item => item.title)).toEqual(["Local", "Nuevo"]);
    expect(merged.games[0].playthroughs).toBe(current.games[0].playthroughs);
    expect(merged.queue).toBe(current.queue);
    expect(merged.missions).toBe(current.missions);
  });
  it("rechaza ID con título diferente", () => {
    const current = createBacklogFixture();
    const incoming = structuredClone(current);
    incoming.games[0].title = "Otra actividad";
    expect(() =>
      mergeExistingActivity(current, incoming, current.games[0].id, { notes: "incoming" })
    ).toThrow();
  });
});
