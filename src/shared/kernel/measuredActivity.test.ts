import { describe, expect, it } from "vitest";
import { normalizeMeasuredProgress, validActivityField } from "./measuredActivity";
import { createBacklogFixture } from "../testing/backlogFixture";
import { normalizeActivityExtras, updateActivityExtras } from "./activityExtras";

describe("campos tipados y progreso", () => {
  const field = { id: "f", label: "Campo", value: "12" };
  it("conserva los campos anteriores como texto", () => {
    expect(validActivityField(field)).toBe(true);
    expect(
      normalizeActivityExtras({ ...createBacklogFixture().games[0], customFields: [field] })
        .customFields
    ).toEqual([field]);
  });
  it("valida números, fechas, booleanos y selección", () => {
    expect(validActivityField({ ...field, type: "number" })).toBe(true);
    expect(validActivityField({ ...field, type: "number", value: "NaN" })).toBe(false);
    expect(validActivityField({ ...field, type: "date", value: "2026-02-30" })).toBe(false);
    expect(validActivityField({ ...field, type: "date", value: "2024-02-29" })).toBe(true);
    expect(validActivityField({ ...field, type: "boolean", value: "false" })).toBe(true);
    expect(validActivityField({ ...field, type: "boolean" })).toBe(false);
    expect(validActivityField({ ...field, type: "select", options: ["12"] })).toBe(true);
    expect(validActivityField({ ...field, type: "select", options: ["13"] })).toBe(false);
  });
  it("conserva cero y no inventa valores ausentes", () => {
    expect(normalizeMeasuredProgress({ unit: " Páginas ", current: 0, target: 200 })).toEqual({
      unit: "Páginas",
      current: 0,
      target: 200,
    });
    expect(normalizeMeasuredProgress({ unit: "Páginas", current: -1, target: 0 })).toEqual({
      unit: "Páginas",
      current: undefined,
      target: undefined,
    });
    const data = createBacklogFixture();
    const game = data.games[0];
    const result = updateActivityExtras(data, {
      ...game,
      measuredProgress: { unit: "Páginas", current: 12, target: 200 },
    });
    expect(result.games[0].progress).toEqual(game.progress);
    expect(result.games[0].measuredProgress?.current).toBe(12);
  });
});
