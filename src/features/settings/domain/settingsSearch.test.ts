import { describe, it, expect } from "vitest";
import { searchSettings } from "./settingsSearch";
describe("buscador de configuración", () => {
  it("acepta acentos y varias palabras y localiza categoría", () => {
    expect(searchSettings("tamano texto").map(x => x.id)).toEqual(["interface"]);
    expect(searchSettings("automático").map(x => x.category)).toEqual(["appearance"]);
    expect(searchSettings("respaldo anterior").map(x => x.id)).toEqual(["recovery"]);
    expect(searchSettings("xyzxyz")).toEqual([]);
    expect(searchSettings(" ")).toEqual([]);
  });
});
