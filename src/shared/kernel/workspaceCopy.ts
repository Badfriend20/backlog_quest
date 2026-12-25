import type { Activity, ActivityVariant, AppPreferences, Mission, QuestData } from "./quest";
import type { ExecutionContext, Journey } from "./journeyModel";
import { quickCopyKey } from "./questSelectors";

type MakeId = () => string;
function idMap(makeId: MakeId) {
  const values = new Map<string, string>();
  return (id: string) => {
    if (!id) return id;
    if (!values.has(id)) values.set(id, makeId());
    return values.get(id)!;
  };
}

function identities(makeId: MakeId) {
  const activity = idMap(makeId),
    resource = idMap(makeId),
    channel = idMap(makeId);
  const access = idMap(makeId),
    journey = idMap(makeId),
    mission = idMap(makeId);
  const rule = idMap(makeId),
    exception = idMap(makeId),
    change = idMap(makeId);
  const contents = new Map<string, ReturnType<typeof idMap>>();
  return {
    activity,
    resource,
    channel,
    access,
    journey,
    mission,
    rule,
    exception,
    change,
    makeId,
    content: (gameId: string, contentId: string) => {
      if (!contents.has(gameId)) contents.set(gameId, idMap(makeId));
      return contents.get(gameId)!(contentId);
    },
  };
}
type Ids = ReturnType<typeof identities>;

function maybe(value: string | undefined, map: (id: string) => string) {
  return value === undefined ? undefined : map(value);
}

function copyAccess(item: ActivityVariant, ids: Ids): ActivityVariant {
  return {
    ...item,
    id: ids.access(item.id),
    platformId: maybe(item.platformId, ids.channel),
    deviceIds: item.deviceIds?.map(ids.resource),
  };
}
function copyContext(context: ExecutionContext, ids: Ids): ExecutionContext {
  return {
    accessId:
      typeof context.accessId === "string" ? ids.access(context.accessId) : context.accessId,
    resourceId:
      typeof context.resourceId === "string"
        ? ids.resource(context.resourceId)
        : context.resourceId,
  };
}
function copyExecution(execution: Journey, gameId: string, ids: Ids): Journey {
  return {
    ...execution,
    id: ids.journey(execution.id),
    scope:
      execution.scope.kind === "content"
        ? { ...execution.scope, contentId: ids.content(gameId, execution.scope.contentId) }
        : execution.scope,
    context: copyContext(execution.context, ids),
    previousContexts: execution.previousContexts.map(item => ({
      ...item,
      context: copyContext(item.context, ids),
    })),
    agenda: execution.agenda
      ? {
          ...execution.agenda,
          exceptions: execution.agenda.exceptions.map(item => ({
            ...item,
            id: ids.exception(item.id),
            changeId: maybe(item.changeId, ids.change),
          })),
        }
      : undefined,
  };
}
function copyActivity(game: Activity, ids: Ids): Activity {
  return {
    ...game,
    id: ids.activity(game.id),
    dependencies: game.dependencies.map(ids.activity),
    copies: game.copies.map(item => copyAccess(item, ids)),
    contents: game.contents.map(item => ({ ...item, id: ids.content(game.id, item.id) })),
    playthroughs: game.playthroughs.map(item => ({
      ...item,
      id: ids.journey(item.id),
      copyId: maybe(item.copyId, ids.access),
      deviceId: maybe(item.deviceId, ids.resource),
      contentId: maybe(item.contentId, id => ids.content(game.id, id)),
      execution: item.execution ? copyExecution(item.execution, game.id, ids) : undefined,
    })),
    sessions: game.sessions?.map(item => ({ ...item, id: ids.makeId() })),
    goals: game.goals?.map(item => ({ ...item, id: ids.makeId() })),
    customFields: game.customFields?.map(item => ({ ...item, id: ids.makeId() })),
  };
}

function filterId(value: string, items: string[], map: (id: string) => string) {
  return items.includes(value) ? map(value) : value; // Filters may hold human-readable names.
}
function copyPreferences(data: QuestData, ids: Ids): AppPreferences {
  const prefs = data.preferences;
  const channel = (value: string) =>
    filterId(
      value,
      data.catalogs.platforms.map(item => item.id),
      ids.channel
    );
  const resource = (value: string) =>
    filterId(
      value,
      data.platforms.map(item => item.id),
      ids.resource
    );
  const theme = idMap(ids.makeId);
  const slot = idMap(ids.makeId);
  const slotId = (id: string) =>
    prefs.slotProfiles.find(item => item.id === id)?.custom ? slot(id) : id;
  return {
    ...prefs,
    activeView: "library",
    quickCopyPresets: prefs.quickCopyPresets.map(item => {
      const platformId = maybe(item.platformId, ids.channel);
      return {
        ...item,
        platformId,
        deviceIds: item.deviceIds.map(ids.resource),
        key: quickCopyKey(item.library, item.ownership, platformId),
      };
    }),
    queueFilters: prefs.queueFilters
      ? {
          ...prefs.queueFilters,
          channel: channel(prefs.queueFilters.channel),
          resource: resource(prefs.queueFilters.resource),
        }
      : undefined,
    smartCollections: prefs.smartCollections?.map(item => ({
      ...item,
      id: ids.makeId(),
      filters: {
        ...item.filters,
        channel: channel(item.filters.channel),
        device: resource(item.filters.device),
      },
    })),
    savedThemes: prefs.savedThemes?.map(item => ({ ...item, id: theme(item.id) })),
    activeSavedThemeId: maybe(prefs.activeSavedThemeId, theme),
    slotProfiles: prefs.slotProfiles.map(item => ({ ...item, id: slotId(item.id) })),
    activeSlotProfileId: slotId(prefs.activeSlotProfileId),
    periodGoals: prefs.periodGoals?.map(item => ({ ...item, id: ids.makeId() })),
    missionTemplates: prefs.missionTemplates?.map(item => ({ ...item, id: ids.makeId() })),
    activityTemplates: prefs.activityTemplates?.map(item => ({
      ...item,
      id: ids.makeId(),
      activity: {
        ...item.activity,
        copies: item.activity.copies.map(copy => ({ ...copyAccess(copy, ids), id: ids.makeId() })),
        contents: item.activity.contents.map(content => ({ ...content, id: ids.makeId() })),
      },
    })),
  };
}

function missionIdentity(mission: Mission, ids: Ids) {
  return mission.id === mission.playthroughId ? ids.journey(mission.id) : ids.mission(mission.id);
}

/** Full clone is deliberate: copy every fact, but all entity identities and cross-links belong to the new space. */
export function duplicateWorkspaceData(
  source: QuestData,
  name: string,
  makeId: MakeId = () => crypto.randomUUID()
): QuestData {
  const data = structuredClone(source);
  const ids = identities(makeId);
  const missions = new Map(data.missions.map(item => [item.id, missionIdentity(item, ids)]));
  const journeyIds = new Set(data.games.flatMap(game => game.playthroughs.map(play => play.id)));
  const missionId = (id: string) =>
    journeyIds.has(id) ? ids.journey(id) : (missions.get(id) ?? ids.mission(id));
  const scheduleId = (id: string) => {
    const old = data.missions.find(
      item => item.scheduleRuleId === id && id === "agenda-" + item.id
    );
    return old ? "agenda-" + missionId(old.id) : ids.rule(id);
  };
  const now = new Date().toISOString();
  return {
    ...data,
    meta: { ...data.meta, title: name.trim(), createdAt: now, updatedAt: now },
    preferences: copyPreferences(data, ids),
    catalogs: {
      ...data.catalogs,
      platforms: data.catalogs.platforms.map(item => ({
        ...item,
        id: ids.channel(item.id),
        compatibleResourceIds: item.compatibleResourceIds?.map(ids.resource),
      })),
    },
    platforms: data.platforms.map(item => ({ ...item, id: ids.resource(item.id) })),
    games: data.games.map(item => copyActivity(item, ids)),
    queue: data.queue.map(item => ({
      ...item,
      gameId: ids.activity(item.gameId),
      preferredCopyId: item.preferredCopyId === null ? null : ids.access(item.preferredCopyId),
      preferredDeviceId: maybe(item.preferredDeviceId, ids.resource),
    })),
    missions: data.missions.map(item => ({
      ...item,
      id: missionId(item.id),
      gameId: ids.activity(item.gameId),
      contentId: ids.content(item.gameId, item.contentId),
      copyId: ids.access(item.copyId),
      activeDeviceId: maybe(item.activeDeviceId, ids.resource),
      playthroughId: ids.journey(item.playthroughId),
      scheduleRuleId: item.scheduleRuleId === null ? null : scheduleId(item.scheduleRuleId),
    })),
    scheduleRules: data.scheduleRules.map(item => ({
      ...item,
      id: scheduleId(item.id),
      missionId: missionId(item.missionId),
    })),
    scheduleOverrides: data.scheduleOverrides.map(item => ({
      ...item,
      id: ids.exception(item.id),
      missionId: missionId(item.missionId),
      changeId: maybe(item.changeId, ids.change),
    })),
    activityLog: data.activityLog.map(item => ({
      ...item,
      id: ids.makeId(),
      gameId: item.gameId === null ? null : ids.activity(item.gameId),
      missionId: item.missionId === null ? null : missionId(item.missionId),
    })),
  };
}
