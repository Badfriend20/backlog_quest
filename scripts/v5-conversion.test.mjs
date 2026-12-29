import { test } from "node:test";
import assert from "node:assert/strict";
import { convertV5 } from "./v5-conversion.mjs";
import { verifyConversion } from "./v5-convert.mjs";

function fixture() {
  const resources = ["a-win", "a-linux", "b-win", "b-linux", "software"].map(id => ({
    id,
    name: id,
    kind: "example",
    active: true,
    priority: "Media",
    notes: "",
  }));
  const source = {
    format: "backlog-quest-space",
    schemaVersion: 5,
    meta: { title: "Synthetic space" },
    settings: {
      vocabularyProfile: "gaming",
      weekStartsOn: 0,
      activeSlotProfileId: "day-night",
      slotProfiles: [
        {
          id: "day-night",
          label: "Day",
          custom: false,
          slots: [
            { id: "first", label: "Morning" },
            { id: "second", label: "Evening" },
          ],
        },
      ],
      quickCopyPresets: [],
      smartCollections: [],
      savedThemes: [],
      customVocabulary: {},
    },
    catalogs: {
      statuses: [],
      queueStates: [],
      priorities: [
        { id: "high", label: "Alta" },
        { id: "medium", label: "Media" },
      ],
      resources,
      resourceKinds: [],
      channels: [{ id: "store", name: "Example store", active: true }],
      accessMethods: ["Propio"],
    },
    activities: [
      {
        id: "game",
        title: "Fictional activity",
        type: "Juego",
        status: "Terminado",
        priority: "Alta",
        suggestedSession: "Noche",
        private: false,
        notes: "Original note",
        tags: ["Example"],
        contents: [
          { id: "main", title: "Part", type: "campaign", status: "finished", notes: "Part note" },
        ],
        dependencies: [],
        availableFrom: null,
        accesses: [
          {
            id: "copy",
            channelId: "store",
            accessMethod: "Propio",
            status: "Disponible",
            priority: "Media",
            resourceIds: ["a-win", "a-linux", "b-win", "b-linux", "software"],
            idealSession: "Noche",
            crossCopyProgress: "separate",
            notes: "Access note",
          },
        ],
        journeys: [
          {
            id: "run",
            ordinal: 1,
            state: "finished",
            scope: { kind: "content", contentId: "main" },
            context: { accessId: "copy", resourceId: "a-linux" },
            previousContexts: [],
            notes: "Historical note",
            completion: "activity",
            snapshot: {
              scopeTitle: "Part back then",
              resourceName: "Old label",
              channelName: "Old store",
            },
            startedOn: "2025-01-01",
            endedOn: "2025-01-02",
            agenda: {
              slots: [{ weekday: 0, slotId: "second" }],
              durationMin: 30,
              durationMax: 60,
              exceptions: [],
            },
          },
        ],
        progress: { checkpoint: "Checkpoint", lastPlayedAt: "2025-01-02", untrackedCompletions: 1 },
      },
    ],
    queue: [
      {
        activityId: "game",
        position: 1,
        state: "queued",
        preferredSlotId: "second",
        replayIntent: "unknown",
        availableFrom: null,
        pinned: true,
        pinnedPosition: 1,
        deferredAt: null,
        reason: "Original reason",
        preferredAccessId: "copy",
        preferredResourceId: "b-win",
        deviceFixed: true,
      },
    ],
    events: [
      {
        id: "ev",
        gameId: "game",
        missionId: "run",
        type: "journey-finished",
        at: "2025-01-02T00:00:00Z",
        description: "Recorded fact",
      },
    ],
  };
  const plan = {
    spaceId: "synthetic",
    environments: [
      { id: "win", name: "Win" },
      { id: "linux", name: "Linux" },
    ],
    groups: [
      {
        id: "a",
        name: "Physical A",
        sources: [
          { id: "a-win", environment: "win" },
          { id: "a-linux", environment: "linux" },
        ],
      },
      {
        id: "b",
        name: "Physical B",
        sources: [
          { id: "b-win", environment: "win" },
          { id: "b-linux", environment: "linux" },
        ],
      },
    ],
    virtualResources: [
      {
        id: "software",
        targets: [
          { group: "a", environment: "win" },
          { group: "b", environment: "win" },
        ],
      },
    ],
  };
  return { source, plan };
}

test("merges only confirmed aliases, preserves scoped history and physical-device assignment", async () => {
  const { source, plan } = fixture();
  const original = structuredClone(source);
  const { document, audit } = convertV5(source, plan);
  assert.deepEqual(source, original);
  assert.equal(document.settings.planning.weekStartsOn, 7);
  assert.equal(document.catalogs.resources.length, 2);
  const [a, b] = document.catalogs.resources;
  assert.notEqual(a.id, b.id);
  assert.equal(a.environmentIds.length, 2);
  const activity = document.activities[0],
    run = activity.executions[0];
  assert.equal(activity.historicalFacts.untrackedCompletions, 1);
  assert.equal(run.result.credit, "activity");
  assert.equal(run.context.resourceId, a.id);
  assert.equal(run.scope.partId, activity.parts[0].id);
  assert.equal(run.snapshot.resourceName, "Old label");
  assert.equal(run.snapshot.partTitle, "Part back then");
  assert.equal(run.agenda.recurrences[0].weekday, 7);
  assert.equal(document.planning.queue[0].assignment.context.resourceId, b.id);
  assert.equal(document.planning.queue[0].pinned, true);
  assert.equal(document.events[0].executionId, run.id);
  assert.deepEqual(audit.mapped.before, audit.mapped.after);
  assert.equal(audit.review.length, 0);
  assert.equal(activity.accesses[0].compatibility.rules.length, 4);
  assert.deepEqual(await verifyConversion(source, document, false), {
    legacyRoundTrip: false,
    canonicalRoundTrip: true,
    blockedFixed: [],
  });
});

test("explicit environmental restriction is audited and not broadened", () => {
  const { source, plan } = fixture();
  plan.platformContexts = [{ platformId: "store", environments: ["win"] }];
  const { document, audit } = convertV5(source, plan);
  assert.equal(document.activities[0].accesses[0].compatibility.rules.length, 2);
  assert(audit.retainedSeparately.some(x => x.field === "compatibility.confirmed-exclusions"));
  // Historical fact stays on Linux even when the future platform policy changes.
  assert.equal(
    document.activities[0].executions[0].context.environmentId,
    document.catalogs.environments[1].id
  );
});

test("ambiguous historical software context stays unknown, never invents host", () => {
  const { source, plan } = fixture();
  source.activities[0].journeys[0].context.resourceId = "software";
  const { document, audit } = convertV5(source, plan);
  assert.equal(document.activities[0].executions[0].context.resourceId, undefined);
  assert.equal(audit.review.length, 1);
});
test("rejects missing mappings, contradictory priorities and unknown nonempty data", () => {
  const { source, plan } = fixture();
  assert.throws(() => convertV5(source, { ...plan, groups: plan.groups.slice(0, 1) }));
  const changed = structuredClone(source);
  changed.catalogs.resources[1].priority = "Alta";
  assert.throws(() => convertV5(changed, plan), /Conflicting priority/);
  changed.catalogs.resources[1].priority = "Media";
  changed.settings.smartCollections = [{ id: "unsupported" }];
  assert.throws(() => convertV5(changed, plan), /Unsupported nonempty/);
});
test("credits part independently, retains unknown dates, fails unresolved live references", () => {
  const { source, plan } = fixture();
  const run = source.activities[0].journeys[0];
  run.completion = "content";
  delete run.startedOn;
  delete run.endedOn;
  const out = convertV5(source, plan);
  const converted = out.document.activities[0].executions[0];
  assert.equal(converted.result.credit, "part");
  assert(!Object.hasOwn(converted, "startedOn") && !Object.hasOwn(converted, "closedOn"));
  assert.equal(out.audit.mapped.after.partCredits, 1);
  source.activities[0].accesses[0].resourceIds.push("missing");
  assert.throws(() => convertV5(source, plan), /Unresolved/);
});
