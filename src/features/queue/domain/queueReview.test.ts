import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { AUTO_DEVICE, reviewQueue } from "./queueReview";

describe("revisión de Lista", () => {
  it("ordena y filtra las asignaciones sin reescribir las posiciones", () => {
    const data = createBacklogFixture();
    data.games[0].title = "Z";
    data.games[1].title = "A";
    data.queue[1].deviceFixed = true;
    const before = structuredClone(data);
    expect(reviewQueue(data, data.queue, "title", "").map(item => item.gameId)).toEqual([
      data.games[1].id,
      data.games[0].id,
    ]);
    expect(reviewQueue(data, data.queue, "device", "").map(item => item.gameId)).toEqual([
      data.games[1].id,
      data.games[0].id,
    ]);
    expect(reviewQueue(data, data.queue, "manual", AUTO_DEVICE)).toEqual([data.queue[0]]);
    expect(reviewQueue(data, data.queue, "manual", data.queue[1].preferredDeviceId!)).toEqual([
      data.queue[1],
    ]);
    expect(data).toEqual(before);
  });
});
