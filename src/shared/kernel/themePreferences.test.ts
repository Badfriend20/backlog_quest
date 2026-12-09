import { describe, it, expect } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import {
  saveTheme,
  exportTheme,
  parseTheme,
  normalizeSavedThemes,
  themeContrastIssues,
  isThemeColors,
} from "./themePreferences";
const palette = createBacklogFixture().preferences.customTheme;
describe("paletas independientes", () => {
  it("guarda, duplica, renombra y no sobrescribe por coincidencia de nombre", () => {
    const first = saveTheme([], "Original", palette)!;
    const second = saveTheme(first, "Copia", palette)!;
    const renamed = saveTheme(second, "Renombrada", palette, first[0].id)!;
    expect(renamed.map(x => x.name)).toEqual(["Renombrada", "Copia"]);
    expect(renamed[0].id).toBe(first[0].id);
    expect(saveTheme(second, "copia", palette)).toBeNull();
    expect(first[0].name).toBe("Original");
  });
  it("valida formato y colores de importación y conserva la paleta", () => {
    const value = { name: "Paleta", colors: palette };
    expect(parseTheme(exportTheme(value))).toEqual(value);
    expect(() => parseTheme('{"name":"Sin formato"}')).toThrow();
    expect(() =>
      parseTheme(exportTheme({ ...value, colors: { ...palette, text: "red" } }))
    ).toThrow();
    expect(isThemeColors(palette)).toBe(true);
  });
  it("detecta contraste insuficiente y no confunde formato válido con accesibilidad", () => {
    const colors = { ...palette, text: palette.panel };
    expect(isThemeColors(colors)).toBe(true);
    expect(themeContrastIssues(colors)).toContain("text / panel");
    expect(
      normalizeSavedThemes([
        { id: "a", name: "Paleta", colors },
        { id: "b", name: "paleta", colors },
      ])
    ).toHaveLength(1);
  });
});
