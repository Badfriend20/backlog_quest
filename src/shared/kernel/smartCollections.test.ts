import { describe, it, expect } from "vitest";
import {
  defaultCollectionFilters,
  normalizeSmartCollections,
  saveSmartCollection,
} from "./smartCollections";
describe("colecciones inteligentes", () => {
  it("guarda y modifica filtros sin copiar actividades", () => {
    const filters = { ...defaultCollectionFilters(), tag: "favoritos" };
    const first = saveSmartCollection([], "Mi lista", filters)!;
    expect(first[0].filters).toEqual(filters);
    expect(saveSmartCollection(first, "mi lista", filters)).toBeNull();
    const edited = saveSmartCollection(first, "Otra", { ...filters, query: "x" }, first[0].id)!;
    expect(edited).toHaveLength(1);
    expect(edited[0].id).toBe(first[0].id);
    expect(first[0].filters.query).toBe("");
    expect(normalizeSmartCollections(JSON.parse(JSON.stringify(edited)))).toEqual(edited);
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
