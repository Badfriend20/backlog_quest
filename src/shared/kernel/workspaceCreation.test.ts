import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import { createIndependentWorkspace } from "./workspaceCreation";
import { emptyCatalogSelection, type WorkspaceCreation } from "./workspaces";

function options(patch: Partial<WorkspaceCreation> = {}): WorkspaceCreation {
  return {
    name: "Lectura",
    sourceId: "default",
    profile: "reading",
    customVocabulary: {},
    catalogs: emptyCatalogSelection(),
    suggestedCatalogs: false,
    appearance: false,
    planning: false,
    ...patch,
  };
}

describe("creación de espacios desde cero", () => {
  it("no copia catálogos, historia, configuraciones ni notas implícitamente", () => {
    const source = createBacklogFixture();
    source.games[0].private = true;
    source.games[0].notes = "DATOS DEL ORIGEN";
    source.preferences.theme = "forest";
    source.preferences.rules = ["DATOS DEL ORIGEN"];
    source.preferences.periodGoals = [
      { id: "personal-goal", period: "2026", metric: "minutes", target: 500 },
    ];
    const workspace = createIndependentWorkspace(createBacklogFixture(), source, options());
    expect(workspace.preferences.vocabularyProfile).toBe("reading");
    expect(workspace.preferences.activeView).toBe("library");
    expect(workspace.preferences.theme).toBe("midnight");
    expect(workspace.catalogs.platforms).toEqual([]);
    expect(workspace.catalogs.ownership).toEqual([]);
    expect(workspace.catalogs.deviceKinds).toEqual([]);
    expect(workspace.platforms).toEqual([]);
    expect(workspace.games).toEqual([]);
    expect(workspace.queue).toEqual([]);
    expect(workspace.missions).toEqual([]);
    expect(JSON.stringify(workspace)).not.toContain("DATOS DEL ORIGEN");
    expect(source.games).toHaveLength(2);
  });
  it("copia únicamente entidades elegidas, con compatibilidad recortada a sus recursos", () => {
    const source = createBacklogFixture();
    const channel = source.catalogs.platforms[0],
      resource = source.platforms[0];
    channel.compatibleResourceIds = source.platforms.map(item => item.id);
    resource.notes = "No copiar notas";
    let count = 0;
    const workspace = createIndependentWorkspace(
      createBacklogFixture(),
      source,
      options({
        catalogs: {
          channelIds: [channel.id],
          resourceIds: [resource.id],
          accessMethods: [source.catalogs.ownership[0]],
        },
        appearance: true,
      }),
      () => "new-" + ++count
    );
    expect(workspace.platforms).toHaveLength(1);
    expect(workspace.catalogs.platforms).toHaveLength(1);
    expect(workspace.catalogs.platforms[0].id).not.toBe(channel.id);
    expect(workspace.platforms[0].id).not.toBe(resource.id);
    expect(workspace.catalogs.platforms[0].compatibleResourceIds).toEqual([
      workspace.platforms[0].id,
    ]);
    expect(workspace.platforms[0].notes).toBe("");
    expect(workspace.catalogs.ownership).toEqual([source.catalogs.ownership[0]]);
  });
  it("las sugerencias son opcionales y no crean instancias de recursos ni canales", () => {
    const data = createBacklogFixture();
    const workspace = createIndependentWorkspace(data, data, options({ suggestedCatalogs: true }));
    expect(workspace.catalogs.ownership).toContain("Biblioteca");
    expect(workspace.catalogs.deviceKinds).toContain("lector electrónico");
    expect(workspace.platforms).toEqual([]);
    expect(workspace.catalogs.platforms).toEqual([]);
  });
  it("rechaza selección desactualizada antes de crear", () => {
    const data = createBacklogFixture();
    expect(() =>
      createIndependentWorkspace(
        data,
        data,
        options({ catalogs: { channelIds: ["missing"], resourceIds: [], accessMethods: [] } })
      )
    ).toThrow();
  });
});
