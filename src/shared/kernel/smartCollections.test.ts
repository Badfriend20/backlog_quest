import { describe, it, expect } from "vitest";
import {
  defaultCollectionFilters,
  normalizeSmartCollections,
} from "./smartCollections";
describe("colecciones inteligentes", () => {
  it("conserva filtros históricos al normalizar respaldos", () => {
    const filters = { ...defaultCollectionFilters(), tag: "favoritos", query: "x" };
    const saved = [{ id: "legacy", name: "Mi lista", filters }];
    expect(normalizeSmartCollections(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });
  it("acepta respaldos sin colecciones y filtra duplicados", () => {
    expect(normalizeSmartCollections(undefined)).toEqual([]);
    const items = [
      { id: "a", name: "Nombre", filters: { favoriteOnly: true } },
      { id: "b", name: "nombre", filters: {} },
    ];
    expect(normalizeSmartCollections(items)).toEqual([
      { id: "a", name: "Nombre", filters: { ...defaultCollectionFilters(), favoriteOnly: true } },
    ]);
  });
});
