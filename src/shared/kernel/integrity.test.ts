import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { inspectIntegrity } from "./integrity";
describe("diagnóstico de integridad", () => {
  it("detecta IDs duplicados y recursos inexistentes", () => {
    const data = createBacklogFixture();
    data.games.push(structuredClone(data.games[0]));
    data.catalogs.platforms[0].compatibleResourceIds = ["missing"];
    const issues = inspectIntegrity(data);
    expect(issues.some(item => item.severity === "error" && item.path === "games")).toBe(true);
    expect(
      issues.some(
        item => item.path.startsWith("catalogs.platforms") && item.message.includes("missing")
      )
    ).toBe(true);
  });
  it("distingue incompatibilidad de referencia perdida", () => {
    const data = createBacklogFixture();
    const copy = data.games[0].copies[0];
    const channel = data.catalogs.platforms.find(item => item.id === copy.platformId)!;
    channel.compatibleResourceIds = [];
    expect(
      inspectIntegrity(data).some(
        item => item.severity === "warning" && item.message.includes("no compatible")
      )
    ).toBe(true);
  });
});
