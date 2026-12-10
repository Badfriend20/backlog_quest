import type {
  Activity,
  QuestData,
  ActivityTemplate,
  MissionTemplate,
  DashboardModule,
} from "./quest";
import { nextGeneratedId, compatibleResourceIds, deviceLabel } from "./questSelectors";
export const DASHBOARD_MODULES: readonly DashboardModule[] = [
  "metrics",
  "missions",
  "today",
  "rotation",
  "resources",
  "log",
];
export function validCover(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 240000) return false;
  if (/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value)) return true;
  if (value.length > 4096 || !/^https:\/\//i.test(value) || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}
export function wouldCreateDependencyCycle(
  games: Activity[],
  id: string,
  dependencyId: string
): boolean {
  const byId = new Map(games.map(game => [game.id, game]));
  const seen = new Set<string>();
  const pending = [dependencyId];
  while (pending.length) {
    const current = pending.pop()!;
    if (current === id) return true;
    if (seen.has(current)) continue;
    seen.add(current);
    pending.push(...(byId.get(current)?.dependencies ?? []));
  }
  return false;
}
export type ActivityBulkPatch = {
  favorite?: boolean;
  archived?: boolean;
  priority?: string;
  tag?: string;
};
export function editActivities(
  data: QuestData,
  ids: string[],
  patch: ActivityBulkPatch
): QuestData {
  const selected = new Set(ids);
  const active = new Set(data.missions.filter(m => m.status === "active").map(m => m.gameId));
  const validPriority = data.catalogs.priorities.some(p => p.label === patch.priority);
  const games = data.games.map(game => {
    if (!selected.has(game.id)) return game;
    const result = { ...game };
    if (patch.favorite !== undefined) result.favorite = patch.favorite;
    if (patch.archived !== undefined && (!patch.archived || !active.has(game.id)))
      result.archived = patch.archived;
    if (validPriority) result.priority = patch.priority!;
    if (patch.tag?.trim()) result.tags = [...new Set([...game.tags, patch.tag.trim()])];
    return result;
  });
  return { ...data, games, meta: { ...data.meta, updatedAt: new Date().toISOString() } };
}
export function createActivityTemplate(name: string, game: Activity): ActivityTemplate {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    activity: {
      type: game.type,
      priority: game.priority,
      suggestedSession: game.suggestedSession,
      notes: game.notes,
      tags: [...game.tags],
      contents: structuredClone(game.contents),
      copies: structuredClone(game.copies),
    },
  };
}
export function applyActivityTemplate(
  data: QuestData,
  draft: Activity,
  template: ActivityTemplate
): Activity {
  const source = template.activity;
  const copyIds = data.games.flatMap(g => g.copies.map(c => c.id));
  const contentIds = data.games.flatMap(g => g.contents.map(c => c.id));
  const copies = source.copies.map(copy => {
    const id = nextGeneratedId("C", copyIds);
    copyIds.push(id);
    const channel = data.catalogs.platforms.find(p => p.id === copy.platformId);
    const allowed = compatibleResourceIds(data, channel?.id);
    const deviceIds = (copy.deviceIds ?? []).filter(id => allowed.includes(id));
    return {
      ...copy,
      id,
      platformId: channel?.id,
      library: channel?.name ?? copy.library,
      deviceIds,
      device: deviceLabel(data, deviceIds),
      status: "Disponible",
    };
  });
  return {
    ...draft,
    type: source.type,
    priority: source.priority,
    suggestedSession: source.suggestedSession,
    notes: source.notes,
    tags: [...source.tags],
    copies,
    contents: source.contents
      .filter(c => typeof c.title === "string" && c.title.trim())
      .map(c => {
        const id = nextGeneratedId("CT", contentIds);
        contentIds.push(id);
        return { ...c, id, status: "not-started" };
      }),
    playthroughs: [],
    progress: { chapter: "", completions: 0, replays: 0, lastPlayedAt: null },
    dependencies: [],
    archived: false,
  };
}
export function duplicateActivity(data: QuestData, source: Activity): Activity {
  const id = nextGeneratedId(
    "G",
    data.games.map(g => g.id)
  );
  const draft = {
    ...source,
    id,
    title: `${source.title} (copia)`,
    favorite: false,
    goals: source.goals?.map(goal => ({ ...goal, id: crypto.randomUUID(), done: false })),
    sessions: undefined,
    measuredProgress: source.measuredProgress
      ? { unit: source.measuredProgress.unit, target: source.measuredProgress.target }
      : undefined,
    customFields: source.customFields?.map(field => ({ ...field, id: crypto.randomUUID() })),
    status: "Disponible",
  };
  return applyActivityTemplate(data, draft, {
    id: "duplicate",
    name: "duplicate",
    activity: source,
  });
}
export function normalizedActivityTemplates(value: ActivityTemplate[] | undefined) {
  return Array.isArray(value)
    ? value.filter(
        t =>
          t &&
          typeof t.id === "string" &&
          typeof t.name === "string" &&
          t.name.trim() &&
          t.activity &&
          typeof t.activity.type === "string" &&
          typeof t.activity.notes === "string" &&
          typeof t.activity.priority === "string" &&
          typeof t.activity.suggestedSession === "string" &&
          Array.isArray(t.activity.contents) &&
          t.activity.contents.every(
            content =>
              content && typeof content.title === "string" && typeof content.notes === "string"
          ) &&
          Array.isArray(t.activity.copies) &&
          t.activity.copies.every(
            copy =>
              copy &&
              typeof copy.library === "string" &&
              typeof copy.ownership === "string" &&
              typeof copy.notes === "string" &&
              (copy.deviceIds === undefined ||
                (Array.isArray(copy.deviceIds) &&
                  copy.deviceIds.every(id => typeof id === "string")))
          ) &&
          Array.isArray(t.activity.tags) &&
          t.activity.tags.every(tag => typeof tag === "string")
      )
    : undefined;
}
export function normalizedMissionTemplates(value: MissionTemplate[] | undefined) {
  return Array.isArray(value)
    ? value.filter(
        t =>
          t &&
          typeof t.id === "string" &&
          typeof t.name === "string" &&
          t.name.trim() &&
          Array.isArray(t.sessions) &&
          t.sessions.every(
            session =>
              session &&
              Number.isInteger(session.weekday) &&
              session.weekday >= 0 &&
              session.weekday <= 6 &&
              ["first", "second", "secondary", "flexible"].includes(session.slotId)
          ) &&
          Number.isInteger(t.durationMin) &&
          Number.isInteger(t.durationMax) &&
          t.durationMin >= 10 &&
          t.durationMax <= 600 &&
          t.durationMax >= t.durationMin &&
          typeof t.notes === "string"
      )
    : undefined;
}
