// Offline, one-shot v5 -> v6 conversion. Never imported by the application.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
const id = (kind, ...parts) => kind + "-" + hash(parts);
const unique = items => [...new Set(items)];
const nonempty = value => (typeof value === "string" && value.trim() ? value : undefined);
const compact = obj => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
const note = (...lines) => lines.filter(nonempty).join("\n");
const choice = (value, map, field) => {
  assert(Object.hasOwn(map, value), "Unsupported value: " + field);
  return map[value];
};
const index = (items, field) => {
  const out = new Map();
  for (const item of items) {
    assert(nonempty(item.id) && !out.has(item.id), "Missing or duplicate " + field);
    out.set(item.id, item);
  }
  return out;
};
const get = (map, key, field) => {
  assert(map.has(key), "Unresolved " + field);
  return map.get(key);
};
const priority = v =>
  choice(
    v,
    {
      S: "critical",
      Alta: "high",
      Media: "normal",
      Baja: "low",
      critical: "critical",
      high: "high",
      normal: "normal",
      medium: "normal",
      low: "low",
      s: "critical",
    },
    "priority"
  );
const availability = v =>
  choice(
    v,
    {
      Disponible: "available",
      "En la mira": "available",
      "En uso": "available",
      "En curso": "available",
      Terminado: "available",
      Completado: "available",
      Pausado: "available",
      "En cola": "available",
      "En cola inmediata": "available",
      "En lista": "available",
      Wishlist: "wanted",
      "No disponible": "unavailable",
      "Próximo lanzamiento": "unknown",
      Jugando: "available",
      "Jugando secundario": "available",
      Rejugando: "available",
      Abandonado: "available",
      "Probablemente no lo juegue": "available",
    },
    "access.status"
  );
const credit = v => choice(v, { activity: "activity", content: "part", none: "none" }, "credit");
const intent = v =>
  choice(
    v,
    {
      active: "next",
      queued: "next",
      paused: "next",
      deferred: "later",
      replay: "repeat",
      "replay-later": "later",
      archived: "undecided",
      "low-interest": "later",
      blocked: "next",
      wishlist: "wishlist",
    },
    "queue.state"
  );
const repeat = v =>
  choice(v, { yes: "repeat", maybe: "later", no: "stop", unknown: "ask" }, "replayIntent");
const rulesKey = match => JSON.stringify([match.resourceId, match.environmentId]);
const uniqPairs = pairs => [...new Map(pairs.map(x => [rulesKey(x), x])).values()];
const policy = (pairs, fallback = "deny") => ({
  default: fallback,
  rules: uniqPairs(pairs).map(match => ({ effect: "allow", match })),
});
const slug = value =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

// An unfamiliar field must never pass silently. Optional unsupported nonempty features require
// expanding the converter before use. The private audit records fields with no direct equivalent.
function fields(record, allowed, label) {
  for (const k of Object.keys(record))
    assert(allowed.split(" ").includes(k), "Unmapped field: " + label + "." + k);
}
function emptyOptional(record, keys) {
  for (const key of keys) {
    const v = record[key];
    assert(
      v == null ||
        (Array.isArray(v) && !v.length) ||
        (typeof v === "object" && !Object.keys(v).length),
      "Unsupported nonempty field: " + key
    );
  }
}

export function convertV5(source, plan) {
  assert(
    source.format === "backlog-quest-space" && source.schemaVersion === 5,
    "Expected a single schema v5 space"
  );
  fields(source, "format schemaVersion meta settings catalogs activities queue events", "source");
  fields(source.meta, "title createdAt updatedAt source notes", "meta");
  assert(nonempty(plan.spaceId), "Explicit new space identity required");
  const old = source.catalogs,
    settings = source.settings;
  fields(
    old,
    "statuses priorities queueStates channels accessMethods resourceKinds resources",
    "catalogs"
  );
  const audit = { mapped: {}, retainedSeparately: [], review: [] };
  const retain = (field, owner, value, reason) =>
    audit.retainedSeparately.push({ field, owner, value, reason });
  const review = (field, owner, value, reason) =>
    audit.review.push({ field, owner, value, reason });
  const originalResources = index(old.resources, "resource");
  const originalPlatforms = index(old.channels, "platform");
  const platformIds = new Map(old.channels.map(x => [x.id, id("platform", x.id)]));
  const methodIds = new Map(old.accessMethods.map(x => [x, id("method", x)]));
  assert(methodIds.size === old.accessMethods.length, "Duplicate method");
  const activityIds = new Map(source.activities.map(x => [x.id, id("activity", x.id)]));
  assert(activityIds.size === source.activities.length, "Duplicate activity");
  const envIds = new Map(plan.environments.map(x => [x.id, id("env", x.id)]));
  assert(envIds.size === plan.environments.length, "Duplicate environment");
  const groups = index(plan.groups, "physical group");
  const mappings = new Map(),
    resourceIds = new Map(plan.groups.map(x => [x.id, id("resource", x.id)]));
  for (const group of plan.groups) {
    assert(group.sources.length, "Physical group has no source");
    for (const s of group.sources) {
      get(originalResources, s.id, "group resource");
      assert(!mappings.has(s.id), "Resource mapped more than once");
      assert(
        s.environment === null || envIds.has(s.environment),
        "Explicit source environment required (null for no separate OS)"
      );
      mappings.set(s.id, [
        {
          resourceId: get(resourceIds, group.id, "resource"),
          environmentId: s.environment === null ? null : get(envIds, s.environment, "environment"),
        },
      ]);
    }
  }
  for (const virtual of plan.virtualResources ?? []) {
    get(originalResources, virtual.id, "virtual resource");
    assert(!mappings.has(virtual.id), "Virtual and physical group overlap");
    assert(virtual.targets.length, "Virtual resource needs confirmed host contexts");
    mappings.set(
      virtual.id,
      uniqPairs(
        virtual.targets.flatMap(t => {
          const group = get(groups, t.group, "virtual host");
          assert(
            group.sources.some(s => s.environment === t.environment),
            "Virtual target environment is not on host"
          );
          return [
            {
              resourceId: get(resourceIds, t.group, "virtual host"),
              environmentId:
                t.environment === null ? null : get(envIds, t.environment, "virtual environment"),
            },
          ];
        })
      )
    );
    retain(
      "catalogs.resources.virtual",
      virtual.id,
      get(originalResources, virtual.id, "virtual resource"),
      "Software, not physical resource. Original metadata retained in audit."
    );
  }
  assert(
    mappings.size === originalResources.size,
    "Every source resource requires an explicit physical or virtual mapping"
  );
  const resources = plan.groups.map(g => {
    const originals = g.sources.map(s => get(originalResources, s.id, "resource"));
    for (const r of originals) fields(r, "id name kind active priority notes cover", "resource");
    assert(
      g.sources.every(s => s.environment === null) || g.sources.every(s => s.environment !== null),
      "Mixed applicable and non-applicable environments require review"
    );
    const priorities = unique(originals.map(r => priority(r.priority)));
    assert(
      g.priority || priorities.length === 1,
      "Conflicting priority requires explicit decision"
    );
    const active = unique(originals.map(r => r.active));
    assert(
      g.retired !== undefined || active.length === 1,
      "Conflicting active flags require explicit decision"
    );
    if (originals.length > 1)
      retain(
        "catalogs.resources.group",
        g.id,
        originals,
        "Confirmed physical consolidation; alternate metadata and labels retained."
      );
    return compact({
      id: get(resourceIds, g.id, "resource"),
      name: g.name,
      kind: g.kind ?? originals[0].kind,
      priority: g.priority ? priority(g.priority) : priorities[0],
      retired: g.retired ?? !active[0],
      aliases: unique(originals.map(r => r.name).filter(n => n !== g.name)),
      cover: nonempty(originals.find(r => nonempty(r.cover))?.cover),
      notes: note(...unique(originals.filter(r => nonempty(r.notes)).map(r => r.notes))),
      environmentIds: unique(
        g.sources
          .map(s => s.environment)
          .filter(e => e !== null)
          .map(e => get(envIds, e, "resource environment"))
      ),
    });
  });
  const environments = plan.environments.map(e => ({
    id: get(envIds, e.id, "environment"),
    name: e.name,
  }));
  const overrides = new Map((plan.platformContexts ?? []).map(x => [x.platformId, x]));
  assert(overrides.size === (plan.platformContexts ?? []).length, "Duplicate platform decision");
  for (const x of overrides.values()) get(originalPlatforms, x.platformId, "platform decision");
  function pairs(ids, platformId, owner) {
    const original = uniqPairs(ids.flatMap(x => get(mappings, x, "compatibility resource")));
    const override = overrides.get(platformId);
    if (!override) return original;
    const allowed = new Set(
      override.environments.map(e =>
        e === null ? null : get(envIds, e, "platform override environment")
      )
    );
    const filtered = original.filter(x => allowed.has(x.environmentId));
    if (filtered.length !== original.length)
      retain(
        "compatibility.confirmed-exclusions",
        owner,
        original.filter(x => !allowed.has(x.environmentId)),
        "Explicit platform environment decision"
      );
    return filtered;
  }
  const platforms = old.channels.map(x => {
    fields(x, "id name active cover compatibleResourceIds", "channel");
    return compact({
      id: get(platformIds, x.id, "platform"),
      name: x.name,
      retired: !x.active,
      cover: nonempty(x.cover),
      compatibility:
        x.compatibleResourceIds === undefined
          ? { default: "unknown" }
          : policy(pairs(x.compatibleResourceIds, x.id, x.id)),
    });
  });
  const methods = old.accessMethods.map(x => {
    const display = settings.ownershipDisplayRules?.[slug(x)];
    return compact({
      id: get(methodIds, x, "method"),
      name: x,
      displayLabel: nonempty(display?.label),
      hideLabel: display?.hidden,
    });
  });
  const slots = [],
    slotProfiles = [],
    profileMaps = new Map();
  const slot = (key, name) => {
    const slotId = id("slot", key);
    slots.push({ id: slotId, name });
    return slotId;
  };
  const secondary = slot("secondary", settings.secondarySlotLabel ?? "Secundario");
  const flexible = slot("flexible", settings.flexibleSlotLabel ?? "Flexible");
  for (const profile of settings.slotProfiles ?? []) {
    fields(profile, "id label custom slots", "slot profile");
    assert(!profileMaps.has(profile.id), "Duplicate slot profile");
    const ids = new Map([
      ["secondary", secondary],
      ["flexible", flexible],
    ]);
    const named = profile.slots.map(s => {
      fields(s, "id label", "slot");
      assert(!ids.has(s.id), "Duplicate slot in profile");
      const sid = slot(profile.id + ":" + s.id, s.label);
      ids.set(s.id, sid);
      return sid;
    });
    profileMaps.set(profile.id, ids);
    slotProfiles.push({
      id: id("slot-profile", profile.id),
      name: profile.label,
      slotIds: unique([...named, secondary, flexible]),
    });
  }
  const activeSlots =
    profileMaps.get(settings.activeSlotProfileId) ??
    new Map([
      ["secondary", secondary],
      ["flexible", flexible],
    ]);
  const slotId = s => get(activeSlots, s, "active-profile slot");
  function snapshot(x, a, scope, context) {
    if (x)
      fields(x, "scopeTitle channelName resourceName accessMethodName accessLabel", "snapshot");
    const part =
      scope.kind === "part"
        ? a.contents.find(p => id("part", a.id, p.id) === scope.partId)
        : undefined;
    // Prefer actual snapshot text. For active records missing a legacy snapshot, the known live
    // title/scope give the required description; do not infer historical platform or dates.
    return compact({
      activityTitle: scope.kind === "activity" ? (nonempty(x?.scopeTitle) ?? a.title) : a.title,
      partTitle: scope.kind === "part" ? (nonempty(x?.scopeTitle) ?? part?.title) : undefined,
      accessLabel: nonempty(x?.accessLabel),
      platformName: nonempty(x?.channelName),
      accessMethodName: nonempty(x?.accessMethodName),
      resourceName:
        nonempty(x?.resourceName) ??
        (context.resourceId
          ? nonempty(originalResources.get(context.resourceId)?.name)
          : undefined),
    });
  }
  function context(c, accessMap, owner) {
    fields(c, "accessId resourceId", "context");
    const out = {};
    if (Object.hasOwn(c, "accessId"))
      out.accessId = c.accessId === null ? null : get(accessMap, c.accessId, "context access");
    if (Object.hasOwn(c, "resourceId")) {
      if (c.resourceId === null) {
        out.resourceId = null;
        out.environmentId = null;
      } else {
        const pp = get(mappings, c.resourceId, "context resource");
        if (pp.length === 1) Object.assign(out, pp[0]);
        else {
          review(
            "context.resourceId",
            owner,
            c.resourceId,
            "Virtual software reference has multiple hosts; actual device not recorded."
          );
        }
      }
    }
    return out;
  }
  function agenda(x, owner) {
    fields(x, "slots durationMin durationMax exceptions", "agenda");
    const duration = (min, max) =>
      min === undefined && max === undefined ? undefined : { minMinutes: min, maxMinutes: max };
    return compact({
      recurrences: x.slots.map(s => ({
        weekday: s.weekday === 0 ? 7 : s.weekday,
        slotId: slotId(s.slotId),
      })),
      estimate: duration(x.durationMin, x.durationMax),
      exceptions: x.exceptions.map(e => {
        fields(
          e,
          "id date slotId action changeId notes durationMin durationMax",
          "agenda exception"
        );
        retain(
          "agenda.exceptionIdentity",
          owner,
          compact({ id: e.id, changeId: e.changeId }),
          "New exceptions identified by date/slot"
        );
        return compact({
          on: e.date,
          slotId: slotId(e.slotId),
          action: e.action,
          estimate: duration(e.durationMin, e.durationMax),
          notes: nonempty(e.notes),
        });
      }),
    });
  }
  function access(x, owner) {
    fields(
      x,
      "id channelId accessMethod resourceIds status priority idealSession crossCopyProgress notes retired",
      "access"
    );
    retain(
      "access.legacyDetails",
      owner,
      compact({
        status: x.status,
        priority: x.priority,
        idealSession: x.idealSession,
        crossCopyProgress: x.crossCopyProgress,
      }),
      "Access-level priority and time hint have no v6 executable equivalent; legacy continuity is evidence, not shared progress."
    );
    const mapped = pairs(x.resourceIds ?? [], x.channelId, owner);
    return compact({
      platformId: x.channelId ? get(platformIds, x.channelId, "access platform") : undefined,
      methodId: x.accessMethod ? get(methodIds, x.accessMethod, "access method") : undefined,
      availability: availability(x.status),
      retired: x.retired,
      notes: note(
        x.notes,
        nonempty(x.crossCopyProgress) && x.crossCopyProgress !== "unknown"
          ? "Continuidad registrada: " + x.crossCopyProgress
          : undefined
      ),
      compatibility: x.resourceIds?.length ? policy(mapped) : { default: "unknown" },
    });
  }
  const oldActivities = index(source.activities, "activity");
  const oldQueue = new Map();
  for (const q of source.queue) {
    get(oldActivities, q.activityId, "queue activity");
    assert(!oldQueue.has(q.activityId), "Duplicate queue activity");
    oldQueue.set(q.activityId, q);
  }
  const accessMaps = new Map(),
    runMaps = new Map();
  for (const a of source.activities) {
    const accesses = index(a.accesses, "access");
    const journeys = index(a.journeys, "journey");
    accessMaps.set(a.id, new Map([...accesses.keys()].map(x => [x, id("access", a.id, x)])));
    runMaps.set(a.id, new Map([...journeys.keys()].map(x => [x, id("run", a.id, x)])));
  }
  const activities = source.activities.map(a => {
    fields(
      a,
      "id title type status priority suggestedSession private favorite archived notes tags contents dependencies availableFrom cover accesses journeys progress sessions goals customFields measuredProgress",
      "activity"
    );
    fields(a.progress, "checkpoint lastPlayedAt untrackedCompletions", "progress");
    emptyOptional(a, ["customFields"]); // typed legacy string conversion requires a separate explicit decision
    const oldParts = index(a.contents, "part");
    const partMap = new Map([...oldParts.keys()].map(x => [x, id("part", a.id, x)]));
    const accessMap = get(accessMaps, a.id, "access map"),
      runMap = get(runMaps, a.id, "run map");
    const q = oldQueue.get(a.id);
    const executions = a.journeys.map(j => {
      fields(
        j,
        "id ordinal scope state context previousContexts notes startedOn endedOn completion snapshot agenda checkpoint",
        "journey"
      );
      assert(
        j.scope.kind === "activity" || j.scope.kind === "content",
        "Historical free-text scope requires review"
      );
      const scope =
        j.scope.kind === "activity"
          ? { kind: "activity" }
          : { kind: "part", partId: get(partMap, j.scope.contentId, "journey part") };
      const closed = ["finished", "completed", "abandoned"].includes(j.state);
      const state = closed
        ? "closed"
        : choice(
            j.state,
            { planned: "planned", active: "active", paused: "paused", deferred: "paused" },
            "journey.state"
          );
      if (j.state === "deferred")
        retain("journey.deferred", j.id, j.state, "Mapped to paused; no new resume date.");
      return compact({
        id: get(runMap, j.id, "journey"),
        label: "Recorrido " + j.ordinal,
        scope,
        state,
        context: context(j.context, accessMap, j.id),
        previousContexts: j.previousContexts.map(seg => {
          fields(seg, "context snapshot startedOn endedOn", "previous context");
          return compact({
            context: context(seg.context, accessMap, j.id),
            snapshot: snapshot(seg.snapshot, a, scope, seg.context),
            startedOn: seg.startedOn,
            endedOn: seg.endedOn,
          });
        }),
        startedOn: j.startedOn ?? undefined,
        closedOn: closed ? (j.endedOn ?? undefined) : undefined,
        snapshot: state === "planned" ? undefined : snapshot(j.snapshot, a, scope, j.context),
        result: closed ? { outcome: j.state, credit: credit(j.completion) } : undefined,
        progress: nonempty(j.checkpoint) ? { checkpoint: j.checkpoint } : undefined,
        notes: nonempty(j.notes),
        agenda: j.agenda ? agenda(j.agenda, j.id) : undefined,
      });
    });
    const parts = a.contents.map(p => {
      fields(p, "id title type notes retired status", "content");
      const partId = get(partMap, p.id, "part");
      const credited = executions.some(
        r =>
          r.scope.kind === "part" &&
          r.scope.partId === partId &&
          r.result &&
          r.result.credit !== "none"
      );
      const past = ["finished", "completed"].includes(p.status);
      const facts =
        past && !credited
          ? { untrackedCompletions: 1, notes: "Estado de parte registrado: " + p.status }
          : undefined;
      if (facts)
        review(
          "content.status",
          p.id,
          p.status,
          "Recorded completion without individually attributable journey."
        );
      retain(
        "content.status",
        a.id + ":" + p.id,
        p.status,
        "Derived from credited executions where possible."
      );
      return compact({
        id: partId,
        title: p.title,
        kind: p.type,
        notes: nonempty(p.notes),
        retired: p.retired,
        historicalFacts: facts,
      });
    });
    const count = a.progress.untrackedCompletions;
    assert(Number.isSafeInteger(count) && count >= 0, "Invalid untracked completions");
    const total = count + executions.filter(r => r.result?.credit === "activity").length;
    if (["Terminado", "Completado"].includes(a.status) && total === 0)
      review(
        "activity.status",
        a.id,
        a.status,
        "Completion state has no credited history. Never creates a journey automatically."
      );
    if (
      ["En curso", "Jugando", "Jugando secundario", "Rejugando"].includes(a.status) &&
      !executions.some(r => r.state === "active")
    )
      review("activity.status", a.id, a.status, "Active state lacks active execution.");
    retain(
      "activity.status-and-hint",
      a.id,
      { status: a.status, suggestedSession: a.suggestedSession },
      "Legacy display state and hint; actual state derives from execution and queue."
    );
    const gate =
      a.status === "Wishlist"
        ? "unknown"
        : a.status === "Próximo lanzamiento" && !a.availableFrom
          ? "unknown"
          : "unrestricted";
    const history = compact({
      untrackedCompletions: count || undefined,
      lastUseOn: a.progress.lastPlayedAt ?? undefined,
    });
    return compact({
      id: get(activityIds, a.id, "activity"),
      title: a.title,
      kind: a.type,
      cover: nonempty(a.cover),
      priority: priority(a.priority),
      availability: gate,
      availableFrom: a.availableFrom ?? undefined,
      repeatPreference: q ? repeat(q.replayIntent) : undefined,
      archived: a.archived,
      favorite: a.favorite,
      private: a.private,
      notes: nonempty(a.notes),
      tags: a.tags,
      dependencyIds: a.dependencies.map(x => get(activityIds, x, "dependency")),
      parts,
      accesses: a.accesses.map(x => ({ id: get(accessMap, x.id, "access"), ...access(x, x.id) })),
      executions,
      sessions: (a.sessions ?? []).map(s => {
        fields(s, "id date minutes notes journeyId", "session");
        return compact({
          id: id("session", a.id, s.id),
          on: s.date,
          minutes: s.minutes,
          notes: nonempty(s.notes),
          executionId: s.journeyId ? get(runMap, s.journeyId, "session run") : undefined,
        });
      }),
      goals: a.goals?.map(g => ({ id: id("goal", a.id, g.id), title: g.title, done: g.done })),
      progress:
        nonempty(a.progress.checkpoint) || a.measuredProgress
          ? compact({ checkpoint: nonempty(a.progress.checkpoint), measure: a.measuredProgress })
          : undefined,
      historicalFacts: Object.keys(history).length ? history : undefined,
    });
  });
  const positions = source.queue.map(q => q.position);
  assert(
    positions.every(x => Number.isSafeInteger(x) && x > 0) &&
      new Set(positions).size === positions.length,
    "Queue positions missing or duplicated"
  );
  const queue = [...source.queue]
    .sort((a, b) => a.position - b.position)
    .map((q, i) => {
      fields(
        q,
        "activityId position state preferredSlotId replayIntent availableFrom pinned pinnedPosition deferredAt reason preferredAccessId preferredResourceId deviceFixed",
        "queue entry"
      );
      assert(!q.pinned || q.pinnedPosition === q.position, "Pin and position disagree");
      const a = get(oldActivities, q.activityId, "queue activity");
      assert(
        q.availableFrom == null || q.availableFrom === a.availableFrom,
        "Conflicting release dates"
      );
      if (q.state === "blocked" && !a.dependencies.length && !a.availableFrom)
        review("queue.state", a.id, q.state, "No known blocking condition");
      const legacyContext = compact({
        accessId: q.preferredAccessId ?? undefined,
        resourceId: q.preferredResourceId ?? undefined,
      });
      const translated = context(legacyContext, get(accessMaps, a.id, "access map"), a.id);
      if (q.deviceFixed && (!translated.resourceId || Object.keys(translated).length === 0))
        review("queue.deviceFixed", a.id, true, "Fixed assignment has no recorded context");
      retain(
        "queue.legacy",
        a.id,
        {
          position: q.position,
          state: q.state,
          replayIntent: q.replayIntent,
          deferredAt: q.deferredAt,
          pinnedPosition: q.pinnedPosition,
        },
        "Derived state vs explicit intent; historic deferral date is not future resume date."
      );
      return compact({
        activityId: get(activityIds, a.id, "queue activity"),
        intent: intent(q.state),
        pinned: q.pinned,
        assignment: Object.keys(translated).length
          ? { mode: q.deviceFixed ? "fixed" : "auto", context: translated }
          : undefined,
        preferredSlotId: q.preferredSlotId ? slotId(q.preferredSlotId) : undefined,
        notes: note(
          q.reason,
          q.deferredAt ? "Aplazado anteriormente: " + q.deferredAt : undefined,
          q.position !== i + 1 ? "Posición anterior: " + q.position : undefined
        ),
      });
    });
  const events = source.events.map(e => {
    fields(e, "id type at description gameId missionId", "event");
    const a = e.gameId ? get(activityIds, e.gameId, "event activity") : undefined;
    let run;
    if (e.missionId) {
      const runs = get(runMaps, e.gameId, "event owner");
      run = get(runs, e.missionId, "event execution");
    }
    return compact({
      id: id("event", e.id),
      kind: e.type,
      description: e.description,
      at: e.at ?? undefined,
      activityId: a,
      executionId: run,
    });
  });
  fields(
    settings,
    "smartCollections savedThemes fontScale motionPreference rotationWeights queueFilters dashboardModules theme customTheme vocabularyProfile customVocabulary hidePrivateByDefault activeView activeSlotProfileId slotProfiles secondarySlotLabel flexibleSlotLabel queueDisplayCount deferPosition scheduleWeeks weekStartsOn compactCards showTooltips confirmDestructiveActions autoSuggestNext rules quickCopyPresetsReady quickCopyPresets ownershipDisplayRules periodGoals",
    "settings"
  );
  emptyOptional(settings, ["smartCollections", "savedThemes", "customVocabulary", "periodGoals"]);
  const weights = settings.rotationWeights;
  const presets = (settings.quickCopyPresets ?? []).map((p, i) => {
    fields(
      p,
      "key platformId library ownership status priority idealSession crossCopyProgress notes updatedAt deviceIds",
      "quick preset"
    );
    retain(
      "preset.metadata",
      p.key,
      { library: p.library, updatedAt: p.updatedAt },
      "No timestamp field in v6 preset; preserve original evidence."
    );
    const accessValue = access(
      {
        channelId: p.platformId,
        accessMethod: p.ownership,
        status: p.status,
        priority: p.priority,
        idealSession: p.idealSession,
        crossCopyProgress: p.crossCopyProgress,
        notes: p.notes,
        resourceIds: p.deviceIds,
      },
      p.key
    );
    return {
      id: id("preset", p.key, i),
      name: (p.library || "Acceso") + " · " + (p.ownership || "Método") + " " + (i + 1),
      access: accessValue,
    };
  });
  for (const key of [
    "queueFilters",
    "activeView",
    "confirmDestructiveActions",
    "quickCopyPresetsReady",
  ])
    if (Object.hasOwn(settings, key))
      retain(
        "settings." + key,
        "settings",
        settings[key],
        "Ephemeral state / replaced by safe confirmation or initialization policy."
      );
  retain(
    "catalogs.legacyStates",
    "catalogs",
    { statuses: old.statuses, queueStates: old.queueStates, resourceKinds: old.resourceKinds },
    "Semantic domain states replace mutable state catalogs."
  );
  const priorityDisplay = Object.fromEntries(
    old.priorities.map(p => [
      priority(p.id),
      compact({ label: p.label, description: p.description }),
    ])
  );
  const capabilities = ["parts", "accesses", "resources", "environments", "planning", "progress"];
  if (activities.some(a => a.executions.some(r => r.agenda))) capabilities.push("agenda");
  if (activities.some(a => a.sessions.length)) capabilities.push("sessions");
  if (activities.some(a => a.goals?.length)) capabilities.push("goals");
  const doc = {
    format: "backlog-quest-space",
    schemaVersion: 6,
    space: compact({
      id: plan.spaceId,
      name: source.meta.title,
      createdAt: source.meta.createdAt,
      updatedAt: source.meta.updatedAt,
      source: source.meta.source,
      notes: source.meta.notes,
    }),
    settings: compact({
      profile: settings.vocabularyProfile ?? "gaming",
      capabilities,
      priorityDisplay,
      hidePrivateByDefault: settings.hidePrivateByDefault,
      dashboardModules: settings.dashboardModules,
      showTooltips: settings.showTooltips,
      appearance: compact({
        theme: settings.theme,
        customColors: settings.customTheme,
        fontScale: settings.fontScale,
        density: settings.compactCards ? "compact" : "comfortable",
        motion: settings.motionPreference,
      }),
      planning: compact({
        slotProfiles,
        preferredSlotProfileId: settings.activeSlotProfileId
          ? id("slot-profile", settings.activeSlotProfileId)
          : undefined,
        weekStartsOn: settings.weekStartsOn === 0 ? 7 : settings.weekStartsOn,
        scheduleWeeks: settings.scheduleWeeks,
        recommendationCount: settings.queueDisplayCount,
        deferPosition: settings.deferPosition,
        autoSuggestNext: settings.autoSuggestNext,
        rulesNotes: settings.rules,
        weights: weights
          ? {
              activityPriority: weights.priority,
              manualOrder: weights.manualOrder,
              resourceRecency: weights.rotationDebt,
              resourcePriority: weights.devicePriority,
              resourceBusy: weights.activeDevicePenalty,
              diversity: weights.diversityAdjustment,
            }
          : undefined,
      }),
      presets: { accesses: presets },
    }),
    catalogs: { resources, environments, platforms, accessMethods: methods, slots },
    activities,
    planning: { queue },
    events,
  };
  if (weights)
    retain(
      "settings.rotationWeights",
      "settings",
      weights,
      "Mapped concepts; new scoring scale is not numerically equivalent."
    );
  const before = {
    activities: source.activities.length,
    parts: source.activities.reduce((n, a) => n + a.contents.length, 0),
    accesses: source.activities.reduce((n, a) => n + a.accesses.length, 0),
    executions: source.activities.reduce((n, a) => n + a.journeys.length, 0),
    activityCredits: source.activities.reduce(
      (n, a) =>
        n +
        a.progress.untrackedCompletions +
        a.journeys.filter(j => j.completion === "activity").length,
      0
    ),
    partCredits: source.activities.reduce(
      (n, a) => n + a.journeys.filter(j => j.completion === "content").length,
      0
    ),
    queue: source.queue.length,
    events: source.events.length,
    presets: (settings.quickCopyPresets ?? []).length,
  };
  const after = {
    activities: activities.length,
    parts: activities.reduce((n, a) => n + a.parts.length, 0),
    accesses: activities.reduce((n, a) => n + a.accesses.length, 0),
    executions: activities.reduce((n, a) => n + a.executions.length, 0),
    activityCredits: activities.reduce(
      (n, a) =>
        n +
        (a.historicalFacts?.untrackedCompletions ?? 0) +
        a.executions.filter(j => j.result?.credit === "activity").length,
      0
    ),
    partCredits: activities.reduce(
      (n, a) => n + a.executions.filter(j => j.result?.credit === "part").length,
      0
    ),
    queue: queue.length,
    events: events.length,
    presets: presets.length,
  };
  assert.deepEqual(after, before, "Aggregate conservation failure");
  // Private, deterministic identity map for independent reconciliation and future review.
  audit.identityMap = {
    activities: Object.fromEntries(activityIds),
    resources: Object.fromEntries(mappings),
    platforms: Object.fromEntries(platformIds),
    methods: Object.fromEntries(methodIds),
    environments: Object.fromEntries(envIds),
    accessByActivity: Object.fromEntries(
      [...accessMaps].map(([a, m]) => [a, Object.fromEntries(m)])
    ),
    executionByActivity: Object.fromEntries(
      [...runMaps].map(([a, m]) => [a, Object.fromEntries(m)])
    ),
    partsByActivity: Object.fromEntries(
      source.activities.map(a => [
        a.id,
        Object.fromEntries(a.contents.map(p => [p.id, id("part", a.id, p.id)])),
      ])
    ),
  };
  // Reconcile each record as well as the aggregate: moving a credit to another activity must fail.
  for (let i = 0; i < source.activities.length; i++) {
    const from = source.activities[i],
      to = activities[i];
    assert.equal(to.title, from.title);
    assert.equal(to.private, from.private);
    assert.equal(to.priority, priority(from.priority));
    assert.equal(to.parts.length, from.contents.length);
    assert.equal(to.accesses.length, from.accesses.length);
    assert.equal(to.executions.length, from.journeys.length);
    assert.equal(to.historicalFacts?.untrackedCompletions ?? 0, from.progress.untrackedCompletions);
    assert.equal(to.historicalFacts?.lastUseOn ?? null, from.progress.lastPlayedAt ?? null);
    for (let j = 0; j < from.journeys.length; j++) {
      const r = from.journeys[j],
        t = to.executions[j];
      assert.equal(t.startedOn ?? null, r.startedOn ?? null);
      assert.equal(t.closedOn ?? null, r.endedOn ?? null);
      assert.equal(t.result?.credit ?? null, r.completion ? credit(r.completion) : null);
      if (t.result) assert.equal(t.result.outcome, r.state);
    }
  }
  audit.mapped = {
    before,
    after,
    sourceResources: old.resources.length,
    physicalResources: resources.length,
    environments: environments.length,
    sourcePlatforms: old.channels.length,
    platforms: platforms.length,
  };
  return { document: doc, audit };
}
