import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import {
  exportPartial,
  parsePartial,
  partialImportDocument,
} from "../../../shared/kernel/partialExport";
import { mergePortableCatalogs } from "../../../shared/kernel/portableCatalogs";
import { clearWorkspaceTracking } from "../../../shared/kernel/workspaces";
import { decodeSpaceDocument } from "./spaceDocument";
import { storeActivity } from "../../../shared/kernel/spaceRecords";
import { mergeSelectedActivities } from "../../../shared/kernel/selectiveImport";

describe("exportaciones parciales", () => {
  it("exporta una actividad con sus referencias, no información de otras actividades", () => {
    const data = createBacklogFixture();
    data.games[0].playthroughs = [];
    data.missions = [];
    data.scheduleRules = [];
    data.games[1].private = true;
    data.games[1].notes = "SECRETO";
    const bundle = exportPartial(data, "activities", data.games[0].id);
    expect(bundle.kind).toBe("activities");
    if (bundle.kind !== "activities") throw new Error("Formato inesperado");
    expect(bundle.activities).toEqual([storeActivity(data.games[0])]);
    expect(bundle.catalogs.resources).toHaveLength(1);
    expect(bundle.catalogs.channels).toHaveLength(1);
    expect(JSON.stringify(bundle)).not.toContain("SECRETO");
    expect(JSON.stringify(bundle)).not.toContain(data.games[1].title);
    expect(parsePartial(JSON.stringify(bundle))).toEqual(JSON.parse(JSON.stringify(bundle)));
    const incoming = decodeSpaceDocument(partialImportDocument(data, bundle));
    expect(incoming.missions).toEqual([]);
    expect(incoming.scheduleRules).toEqual([]);
    expect(incoming.activityLog).toEqual([]);
    const current = clearWorkspaceTracking(data, "Destino");
    const result = mergeSelectedActivities(current, incoming, [data.games[0].id]);
    expect(result.games.map(storeActivity)).toEqual([storeActivity(data.games[0])]);
  });
  it("requiere autorización para incluir dependencias privadas y conserva sus IDs", () => {
    const data = createBacklogFixture();
    data.games[0].playthroughs = [];
    data.missions = [];
    data.scheduleRules = [];
    data.games[1].private = true;
    data.games[0].dependencies = [data.games[1].id];
    expect(() => exportPartial(data, "activities", data.games[0].id)).toThrow();
    const bundle = exportPartial(data, "activities", data.games[0].id, true);
    if (bundle.kind !== "activities") throw new Error("Formato inesperado");
    expect(bundle.activities.map(game => game.id)).toEqual(data.games.map(game => game.id));
  });
  it("exporta configuración general sin filtros, objetivos ni registros", () => {
    const data = createBacklogFixture();
    data.preferences.rules = ["NOTA PRIVADA"];
    data.preferences.periodGoals = [{ id: "g", period: "2026", metric: "minutes", target: 60 }];
    const bundle = exportPartial(data, "settings");
    const raw = JSON.stringify(bundle);
    expect(raw).not.toContain("NOTA PRIVADA");
    expect(raw).not.toContain("periodGoals");
    expect(raw).not.toContain("games");
    expect(parsePartial(raw)).toEqual(bundle);
    expect(() =>
      parsePartial(JSON.stringify({ ...bundle, preferences: { queueDisplayCount: "no válido" } }))
    ).toThrow();
  });
  it("agrega catálogos sin reemplazar existentes y rechaza colisiones", () => {
    const data = createBacklogFixture();
    const bundle = exportPartial(data, "catalogs");
    if (bundle.kind !== "catalogs") throw new Error("Formato inesperado");
    const incoming = decodeSpaceDocument(partialImportDocument(data, bundle));
    const current = { ...data, platforms: [] };
    const result = mergePortableCatalogs(current, incoming);
    expect(result.platforms).toEqual(data.platforms);
    expect(result.games).toBe(current.games);
    incoming.platforms[0].name = "Conflicto";
    expect(() => mergePortableCatalogs(data, incoming)).toThrow();
  });
});
