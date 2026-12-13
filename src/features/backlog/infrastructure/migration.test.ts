import { describe, expect, it } from "vitest";
import defaultBacklogJson from "../../../data/backlog.json";
import { quickCopyKey } from "../../../shared/kernel/questSelectors";
import { withBacklogFixture } from "../../../shared/testing/backlogFixture";
import { createActivityTemplate } from "../../../shared/kernel/activityTools";
import { defaultCollectionFilters } from "../../../shared/kernel/smartCollections";
import { normalizeBacklog } from "./migration";

describe("normalización del formato actual", () => {
  it("conserva portadas opcionales de recursos y canales en el respaldo", () => {
    const data = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    data.platforms[0].cover = "https://example.com/resource.png";
    data.catalogs.platforms[0].cover = "https://example.com/channel.png";
    const restored = normalizeBacklog(JSON.parse(JSON.stringify(data)));
    expect(restored.platforms[0].cover).toBe(data.platforms[0].cover);
    expect(restored.catalogs.platforms[0].cover).toBe(data.catalogs.platforms[0].cover);
    data.platforms[0].cover = "javascript:alert(1)";
    data.catalogs.platforms[0].cover = "http://example.com/channel.png";
    const invalid = normalizeBacklog(data);
    expect(invalid.platforms[0].cover).toBeUndefined();
    expect(invalid.catalogs.platforms[0].cover).toBeUndefined();
  });
  it("repara referencias huérfanas de misiones inactivas sin tocar el historial activo", () => {
    const data = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    const active = data.missions[0];
    const finished = {
      ...active,
      id: "historical-mission",
      status: "finished" as const,
      scheduleRuleId: active.scheduleRuleId,
      finishedAt: "2026-01-01",
    };
    data.missions.push(finished);
    const restored = normalizeBacklog(data);
    expect(restored.missions[0].scheduleRuleId).toBe(active.scheduleRuleId);
    expect(restored.missions[1]).toEqual({ ...finished, scheduleRuleId: null });
    expect(restored.scheduleRules).toEqual(data.scheduleRules);
    expect(normalizeBacklog(restored).missions).toEqual(restored.missions);
  });
  it("conserva las preferencias nuevas de fase seis en JSON 2", () => {
    const data = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    data.preferences.smartCollections = [
      {
        id: "collection",
        name: "Favoritos",
        filters: { ...defaultCollectionFilters(), favoriteOnly: true },
      },
    ];
    data.preferences.savedThemes = [
      { id: "palette", name: "Paleta", colors: { ...data.preferences.customTheme } },
    ];
    data.preferences.activeSavedThemeId = "palette";
    data.preferences.theme = "custom";
    data.preferences.fontScale = 1.2;
    data.preferences.motionPreference = "reduced";
    const restored = normalizeBacklog(JSON.parse(JSON.stringify(data)));
    expect(restored.preferences).toMatchObject({
      smartCollections: data.preferences.smartCollections,
      savedThemes: data.preferences.savedThemes,
      activeSavedThemeId: "palette",
      theme: "custom",
      fontScale: 1.2,
      motionPreference: "reduced",
    });
    expect(restored.games.map(g => g.id)).toEqual(data.games.map(g => g.id));
    data.preferences.theme = "system";
    expect(normalizeBacklog(data).preferences.theme).toBe("system");
  });
  it("normaliza preferencias inválidas y mantiene compatibilidad con respaldos anteriores", () => {
    const data = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    delete data.preferences.smartCollections;
    delete data.preferences.savedThemes;
    delete data.preferences.fontScale;
    delete data.preferences.motionPreference;
    expect(normalizeBacklog(data).preferences).toMatchObject({
      smartCollections: [],
      savedThemes: [],
      fontScale: 1,
      motionPreference: "system",
    });
    data.preferences.fontScale = 9;
    data.preferences.savedThemes = [
      {
        id: "invalid",
        name: "Inválido",
        colors: { ...data.preferences.customTheme, text: "url(foo)" },
      },
    ];
    expect(normalizeBacklog(data).preferences).toMatchObject({ savedThemes: [], fontScale: 1 });
  });
  it("conserva pesos, filtros y excepciones de calendario de fase 5", () => {
    const data = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    data.preferences.rotationWeights = {
      priority: 2,
      manualOrder: 1,
      rotationDebt: 1,
      devicePriority: 1,
      activeDevicePenalty: 1,
      diversityAdjustment: 0.5,
    };
    data.preferences.queueFilters = {
      query: "prueba",
      state: "queued",
      priority: "",
      channel: "",
      resource: "",
      tag: "",
      dependency: "all",
      availability: "future",
      showArchived: false,
      showPrivate: false,
    };
    data.scheduleOverrides = [
      {
        id: "one",
        missionId: data.missions[0].id,
        date: "2030-02-04",
        action: "add",
        slotId: "first",
        durationMin: 45,
        durationMax: 75,
        notes: "",
        changeId: "group",
      },
    ];
    const restored = normalizeBacklog(JSON.parse(JSON.stringify(data)));
    expect(restored.preferences.rotationWeights).toEqual(data.preferences.rotationWeights);
    expect(restored.preferences.queueFilters).toEqual(data.preferences.queueFilters);
    expect(restored.scheduleOverrides).toEqual(data.scheduleOverrides);
  });
  it("conserva las extensiones de catálogo de fase cuatro al serializar e importar", () => {
    const data = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    const game = data.games[1];
    game.favorite = true;
    game.archived = true;
    game.cover = "data:image/png;base64,abcd";
    game.tags = ["prueba"];
    game.sessions = [{ id: "s", date: "2026-12-08", minutes: 35, notes: "real" }];
    data.preferences.dashboardModules = ["today", "metrics"];
    data.preferences.activityTemplates = [createActivityTemplate("Modelo", game)];
    data.preferences.missionTemplates = [
      {
        id: "template",
        name: "Plan",
        sessions: [{ weekday: 1, slotId: "first" }],
        durationMin: 30,
        durationMax: 60,
        notes: "",
      },
    ];
    const restored = normalizeBacklog(JSON.parse(JSON.stringify(data)));
    expect(restored.games[1]).toMatchObject({
      favorite: true,
      archived: true,
      cover: game.cover,
      tags: game.tags,
      sessions: game.sessions,
    });
    expect(restored.preferences.dashboardModules).toEqual(data.preferences.dashboardModules);
    expect(restored.preferences.activityTemplates).toEqual(data.preferences.activityTemplates);
    expect(restored.preferences.missionTemplates).toEqual(data.preferences.missionTemplates);
  });
  it("importa un respaldo válido con schemaVersion 2", () => {
    const normalized = normalizeBacklog(defaultBacklogJson);

    expect(normalized.schemaVersion).toBe(2);
    expect(normalized.games).toEqual([]);
    expect(normalized.queue).toEqual([]);
    expect(normalized.missions).toEqual([]);
    expect(normalized.platforms).toEqual([]);
    expect(normalized.activityLog).toEqual([]);
    expect(normalized.preferences.quickCopyPresets).toEqual([]);
    expect(normalized.preferences.quickCopyPresetsReady).toBe(false);
  });

  it("normaliza un respaldo compatible al completar campos actuales faltantes", () => {
    const backup = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    backup.preferences.quickCopyPresets = [];
    backup.games[0].contents = undefined as never;

    const normalized = normalizeBacklog(backup);

    expect(normalized.preferences.quickCopyPresetsReady).toBe(true);
    expect(normalized.games[0].contents).toHaveLength(1);
    expect(normalized.games[0].contents[0].id).toBe("main-campaign");
  });

  it("rechaza identificadores duplicados sin modificar el respaldo", () => {
    const backup = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    backup.games.push(structuredClone(backup.games[0]));
    expect(() => normalizeBacklog(backup)).toThrow("identificadores duplicados");
    expect(backup.games[0].id).toBe(backup.games.at(-1)?.id);
  });
  it("rechaza explícitamente schemaVersion 1", () => {
    expect(() => normalizeBacklog({ schemaVersion: 1, games: [] })).toThrow(
      "formato anterior que ya no es compatible"
    );
  });

  it("rechaza una versión desconocida", () => {
    expect(() => normalizeBacklog({ schemaVersion: 99, games: [], queue: [] })).toThrow(
      "respaldo compatible de Backlog Quest"
    );
  });

  it("rechaza un objeto sin la estructura mínima del formato actual", () => {
    expect(() => normalizeBacklog({ schemaVersion: 2, games: [] })).toThrow(
      "respaldo compatible de Backlog Quest"
    );
  });

  it("descarta campos obsoletos de metadatos y recursos", () => {
    const backup = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    const meta = backup.meta as typeof backup.meta & { owner?: string };
    const obsoleteResourceKey = ["current", "Role"].join("");
    const resource = backup.platforms[0] as (typeof backup.platforms)[number] &
      Record<string, string>;
    meta.owner = "Nombre anterior";
    resource[obsoleteResourceKey] = "Principal";

    const normalized = normalizeBacklog(backup);
    const serialized = JSON.stringify(normalized);

    expect("owner" in normalized.meta).toBe(false);
    expect(serialized).not.toContain('"owner"');
    expect(serialized).not.toContain(`"${obsoleteResourceKey}"`);
  });

  it("conserva presets configurados y normaliza su clave", () => {
    const backup = normalizeBacklog(defaultBacklogJson);
    backup.catalogs.platforms = [{ id: "platform-steam", name: "Steam", active: true }];
    backup.preferences.quickCopyPresets = [
      {
        key: "previous-key",
        platformId: "platform-steam",
        library: "Steam",
        ownership: "Propio",
        deviceIds: [],
        status: "Disponible",
        priority: "Media",
        idealSession: "Flexible",
        crossCopyProgress: "unknown",
        notes: "",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];

    const normalized = normalizeBacklog(backup);

    expect(normalized.preferences.quickCopyPresets[0].key).toBe(
      quickCopyKey("Steam", "Propio", "platform-steam")
    );
  });

  it("conserva un catálogo de contenidos vacío definido explícitamente", () => {
    const backup = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    backup.games[0].contents = [];

    expect(normalizeBacklog(backup).games[0].contents).toEqual([]);
  });

  it("completa snapshots históricos de recorridos vinculados", () => {
    const backup = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    const game = backup.games[0];
    const playthrough = game.playthroughs[0];
    const content = game.contents.find(item => item.id === playthrough.contentId);
    delete playthrough.contentTitle;
    delete playthrough.contentType;

    const normalizedPlaythrough = normalizeBacklog(backup).games[0].playthroughs[0];

    expect(normalizedPlaythrough.contentTitle).toBe(content?.title);
    expect(normalizedPlaythrough.contentType).toBe(content?.type);
  });

  it("normaliza weekdays compatibles dentro de schemaVersion 2", () => {
    const backup = withBacklogFixture(normalizeBacklog(defaultBacklogJson));
    const mission = backup.missions[0];
    const rule = backup.scheduleRules[0];
    const compatibleRule = rule as unknown as {
      weekdays: number[];
      sessions?: Array<{ weekday: number; slotId: string }>;
    };
    compatibleRule.weekdays = [1, 3];
    delete compatibleRule.sessions;

    const normalizedRule = normalizeBacklog(backup).scheduleRules[0];

    expect(normalizedRule.sessions).toEqual([
      { weekday: 1, slotId: mission.slotId },
      { weekday: 3, slotId: mission.slotId },
    ]);
    expect("weekdays" in normalizedRule).toBe(false);
  });
});
