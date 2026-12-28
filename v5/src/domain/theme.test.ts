import { describe, expect, it } from "vitest";
import { contrast, inspectPalette, midnightPalette, resolvePalette } from "./theme";
describe("custom color safeguards", () => {
  it("provides WCAG contrast and derives accessible interactive borders", () => {
    const p = inspectPalette(midnightPalette);
    expect(p.errors).toEqual([]);
    expect(p.css).toBeDefined();
    expect(contrast(p.css!["--on-primary"], midnightPalette.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.css!["--control-border"], midnightPalette.panelAlt)).toBeGreaterThanOrEqual(
      3
    );
  });
  it("keeps an unsafe imported color without applying CSS", () => {
    const p = resolvePalette({ theme: "custom", customColors: { text: "#13111d" } });
    expect(p.text).toBe("#13111d");
    expect(inspectPalette(p).errors.length).toBeGreaterThan(0);
    expect(inspectPalette(p).css).toBeUndefined();
  });
  it("supports imported presets and explicit per-space overrides without mutating them", () => {
    const a = {
      theme: "custom" as const,
      savedThemes: [{ id: "t", name: "Color", colors: { primary: "#aaffcc" } }],
      activeSavedThemeId: "t",
      customColors: { accent: "#ffee99" },
    };
    const p = resolvePalette(a);
    expect(p.primary).toBe("#aaffcc");
    expect(p.accent).toBe("#ffee99");
    expect(inspectPalette(p).errors).toEqual([]);
    expect(a.savedThemes[0].colors).toEqual({ primary: "#aaffcc" });
  });
});
