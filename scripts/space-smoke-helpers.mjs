// Test-only view builder for v5 fixture scenarios. Application code never reads these projections.
// The test projection must be self-contained because Playwright evaluates it in the browser.
export function projectSpaceForSmoke(doc) {
  if (doc?.schemaVersion !== 5) throw new Error("El smoke requiere un documento v5.");
  const missions = [],
    scheduleRules = [],
    scheduleOverrides = [];
  const labels = {
    planned: "Planificado",
    active: "En curso",
    paused: "Pausado",
    deferred: "Aplazado",
    finished: "Terminado",
    completed: "Completado",
    abandoned: "Abandonado",
  };
  const games = doc.activities.map(activity => {
    const { journeys, accesses, progress, ...details } = activity;
    const copies = accesses.map(({ channelId, accessMethod, resourceIds, ...copy }) => ({
      ...copy,
      platformId: channelId,
      ownership: accessMethod ?? "",
      deviceIds: resourceIds,
      library: doc.catalogs.channels.find(channel => channel.id === channelId)?.name ?? "",
      device: resourceIds
        // eslint-disable-next-line sonarjs/no-nested-functions
        .map(id => doc.catalogs.resources.find(resource => resource.id === id)?.name)
        .filter(Boolean)
        .join(" / "),
    }));
    const playthroughs = journeys.map(journey => {
      const contentId = journey.scope.contentId;
      const content = activity.contents.find(item => item.id === contentId);
      const copy = copies.find(item => item.id === journey.context.accessId);
      const resource = doc.catalogs.resources.find(item => item.id === journey.context.resourceId);
      const play = {
        id: journey.id,
        number: journey.ordinal,
        execution: journey,
        status: labels[journey.state],
        contentId,
        contentTitle: journey.snapshot?.scopeTitle ?? content?.title ?? activity.title,
        contentType: content?.type,
        copyId: journey.context.accessId,
        deviceId: journey.context.resourceId,
        platform: journey.snapshot?.channelName ?? copy?.library ?? "",
        device: journey.snapshot?.resourceName ?? resource?.name ?? "",
        startedAt: journey.startedOn ?? null,
        finishedAt: journey.endedOn ?? null,
        notes: journey.notes ?? "",
      };
      if (["planned", "active", "paused", "deferred"].includes(journey.state)) {
        const agenda = ["planned", "active"].includes(journey.state) ? journey.agenda : undefined;
        const ruleId = agenda?.slots.length ? "agenda-" + journey.id : null;
        missions.push({
          id: journey.id,
          gameId: activity.id,
          contentId: contentId ?? "",
          contentTitle: play.contentTitle,
          contentType: play.contentType ?? "custom",
          copyId: play.copyId ?? "",
          activeDeviceId: play.deviceId,
          activeDevice: play.device,
          status: journey.state,
          slotId: agenda?.slots[0]?.slotId ?? "flexible",
          playthroughId: journey.id,
          scheduleRuleId: ruleId,
          startedAt: play.startedAt ?? "",
          finishedAt: null,
          notes: play.notes,
        });
        if (ruleId)
          scheduleRules.push({
            id: ruleId,
            missionId: journey.id,
            enabled: true,
            sessions: agenda.slots,
            durationMin: agenda.durationMin,
            durationMax: agenda.durationMax,
          });
        if (agenda)
          scheduleOverrides.push(
            ...agenda.exceptions.map(item => ({
              ...item,
              missionId: journey.id,
              notes: item.notes ?? "",
            }))
          );
      }
      return play;
    });
    const completions =
      progress.untrackedCompletions +
      journeys.filter(item => item.completion === "activity").length;
    return {
      ...details,
      copies,
      playthroughs,
      progress: {
        chapter: progress.checkpoint,
        lastPlayedAt: progress.lastPlayedAt,
        completions,
        replays: Math.max(0, completions - 1),
      },
    };
  });
  const { channels, resources, accessMethods, resourceKinds, ...catalogs } = doc.catalogs;
  return {
    meta: doc.meta,
    preferences: doc.settings,
    games,
    platforms: resources,
    catalogs: {
      ...catalogs,
      platforms: channels,
      ownership: accessMethods,
      deviceKinds: resourceKinds,
    },
    queue: doc.queue.map(({ activityId, preferredAccessId, preferredResourceId, ...item }) => ({
      ...item,
      gameId: activityId,
      preferredCopyId: preferredAccessId,
      preferredDeviceId: preferredResourceId,
      preferredDevice: resources.find(resource => resource.id === preferredResourceId)?.name ?? "",
    })),
    missions,
    scheduleRules,
    scheduleOverrides,
    activityLog: doc.events,
  };
}

// The synthetic scenarios author their input here, including deliberate history and schedule changes.
// There is no use of an old exported file or compatibility reader.
export function packSmokeSpace(data) {
  const {
    platforms: channels,
    ownership: accessMethods,
    deviceKinds: resourceKinds,
    ...catalogs
  } = data.catalogs;
  const activities = data.games.map(({ copies, playthroughs, progress, ...activity }) => {
    const accesses = copies.map(({ platformId, ownership, deviceIds, ...copy }) => {
      delete copy.library;
      delete copy.device;
      return {
        ...copy,
        channelId: platformId,
        accessMethod: ownership || undefined,
        resourceIds: deviceIds ?? [],
      };
    });
    const journeys = playthroughs.map(play => {
      const mission = data.missions.find(
        item => item.gameId === activity.id && item.playthroughId === play.id
      );
      const closed =
        Boolean(play.finishedAt) || ["Terminado", "Completado", "Abandonado"].includes(play.status);
      const state = closed
        ? ({ Abandonado: "abandoned", Completado: "completed" }[play.status] ?? "finished")
        : (mission?.status ?? play.execution?.state ?? "paused");
      const rule = data.scheduleRules.find(item => item.missionId === mission?.id && item.enabled);
      const agenda = rule?.sessions.length
        ? {
            slots: rule.sessions,
            durationMin: rule.durationMin,
            durationMax: rule.durationMax,
            exceptions: data.scheduleOverrides
              .filter(item => item.missionId === mission.id)
              .map(item => {
                const entry = { ...item, slotId: item.slotId ?? mission.slotId };
                delete entry.missionId;
                return entry;
              }),
          }
        : undefined;
      const content = activity.contents.find(item => item.id === play.contentId);
      const copy = copies.find(item => item.id === play.copyId);
      const resourceId = data.platforms.some(item => item.id === play.deviceId)
        ? play.deviceId
        : undefined;
      const started = mission?.startedAt || play.startedAt;
      return {
        id: play.id,
        ordinal: play.number,
        state,
        scope: content ? { kind: "content", contentId: content.id } : { kind: "activity" },
        context: {
          accessId: copy?.id,
          resourceId: copy && !copy.deviceIds?.includes(resourceId) ? undefined : resourceId,
        },
        previousContexts: [],
        startedOn:
          state !== "planned" && started && (!play.finishedAt || started <= play.finishedAt)
            ? started.slice(0, 10)
            : undefined,
        notes: play.notes,
        agenda: closed ? undefined : agenda,
        ...(closed
          ? {
              endedOn: play.finishedAt?.slice(0, 10),
              completion: state === "abandoned" ? "none" : "activity",
              snapshot: {
                scopeTitle: play.contentTitle || content?.title || activity.title,
                channelName: play.platform,
                resourceName: play.device,
              },
            }
          : {}),
      };
    });
    return {
      ...activity,
      accesses,
      journeys,
      progress: {
        checkpoint: progress.chapter,
        lastPlayedAt: progress.lastPlayedAt,
        untrackedCompletions: Math.max(
          0,
          progress.completions - journeys.filter(item => item.completion === "activity").length
        ),
      },
    };
  });
  return {
    format: "backlog-quest-space",
    schemaVersion: 5,
    meta: data.meta,
    settings: data.preferences,
    catalogs: { ...catalogs, channels, resources: data.platforms, accessMethods, resourceKinds },
    activities,
    queue: data.queue.map(({ gameId, preferredCopyId, preferredDeviceId, ...item }) => {
      delete item.preferredDevice;
      return {
        ...item,
        activityId: gameId,
        preferredAccessId: preferredCopyId,
        preferredResourceId: preferredDeviceId,
      };
    }),
    events: data.activityLog,
  };
}
export async function installSpaceReader(page) {
  await page.addInitScript({
    content: `globalThis.readQuestSmoke = key => (${projectSpaceForSmoke.toString()})(JSON.parse(localStorage.getItem(key)))`,
  });
}
