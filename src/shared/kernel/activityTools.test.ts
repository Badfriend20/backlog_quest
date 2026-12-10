import { describe, it, expect } from "vitest";
import type { Activity, QuestData } from "./quest";
import { normalizeActivityExtras } from "./activityExtras";
import {
  duplicateActivity,
  editActivities,
  wouldCreateDependencyCycle,
  validCover,
  normalizedActivityTemplates,
  createActivityTemplate,
} from "./activityTools";
const item = (id: string, dependencies: string[] = []): Activity => ({
  id,
  title: id,
  type: "Actividad",
  priority: "Media",
  status: "Disponible",
  suggestedSession: "Flexible",
  notes: "",
  private: false,
  tags: [],
  progress: { chapter: "", completions: 2, replays: 1, lastPlayedAt: null },
  copies: [],
  playthroughs: [],
  contents: [],
  dependencies,
  availableFrom: null,
});
const data = {
  games: [item("G001", ["G002"]), item("G002", ["G003"]), item("G003")],
  missions: [],
  catalogs: { priorities: [{ label: "Alta" }], platforms: [] },
  platforms: [],
  meta: {},
} as unknown as QuestData;
describe("gestión del catálogo", () => {
  it("descarta plantillas importadas con relaciones de estructura inválida", () => {
    const good = createActivityTemplate("Plantilla", data.games[0]);
    const bad = {
      ...good,
      id: "bad",
      activity: { ...good.activity, copies: [null] },
    } as unknown as typeof good;
    expect(normalizedActivityTemplates([good, bad])).toEqual([good]);
  });
  it("detecta ciclos transitivos sin bloquear dependencias normales", () => {
    expect(wouldCreateDependencyCycle(data.games, "G003", "G001")).toBe(true);
    expect(wouldCreateDependencyCycle(data.games, "G001", "G003")).toBe(false);
  });
  it("duplica con identidad y progreso nuevos", () => {
    const copy = duplicateActivity(data, data.games[0]);
    expect(copy.id).toBe("G004");
    expect(copy.title).toBe("G001 (copia)");
    expect(copy.dependencies).toEqual([]);
    expect(copy.progress.completions).toBe(0);
    expect(copy.playthroughs).toEqual([]);
  });
  it("edita selección sin tocar historial ni archivar misiones activas", () => {
    const next = editActivities(
      {
        ...data,
        missions: [{ gameId: "G001", status: "active" } as QuestData["missions"][number]],
      },
      ["G001", "G002"],
      { archived: true, priority: "Alta", favorite: true }
    );
    expect(next.games[0].archived).not.toBe(true);
    expect(next.games[1].archived).toBe(true);
    expect(next.games[2]).toBe(data.games[2]);
    expect(next.games[1].progress).toBe(data.games[1].progress);
  });
  it("acepta portadas HTTPS y raster incrustado, y rechaza protocolos inseguros", () => {
    expect(validCover("https://example.com/cover.png")).toBe(true);
    expect(validCover("https://example.com/image?id=1")).toBe(true);
    expect(validCover("http://example.com/cover.png")).toBe(false);
    expect(validCover("javascript:alert(1)")).toBe(false);
    expect(validCover("https://user:password@example.com/cover.png")).toBe(false);
    expect(validCover("https://")).toBe(false);
    expect(validCover("https://example.com/" + "a".repeat(4096))).toBe(false);
    expect(validCover("data:image/svg+xml;base64,abc")).toBe(false);
    expect(validCover("data:image/png;base64,abcd")).toBe(true);
    const cover = "https://example.com/cover.jpg";
    expect(normalizeActivityExtras({ ...item("G001"), cover }).cover).toBe(cover);
    expect(
      normalizeActivityExtras({ ...item("G001"), cover: "http://example.com" }).cover
    ).toBeUndefined();
  });
});
