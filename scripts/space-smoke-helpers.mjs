// Assertion adapter for the historical phase smoke suites, not a runtime compatibility layer.
// New creation and workspace scenarios assert the v4 document directly.
export function projectSpaceForSmoke(doc) {
  if (doc?.schemaVersion !== 4) return doc;
  const pending = doc.pendingConversion;
  return {
    ...doc,
    preferences: doc.settings,
    catalogs: {
      ...doc.catalogs,
      platforms: doc.catalogs.channels,
      ownership: doc.catalogs.accessMethods,
      deviceKinds: doc.catalogs.resourceKinds,
    },
    platforms: doc.catalogs.resources,
    games: doc.activities.map(activity => ({
      ...activity,
      copies: activity.accesses,
      playthroughs: pending?.histories.find(item => item.activityId === activity.id)?.records ?? [],
    })),
    missions: pending?.missions ?? [],
    scheduleRules: pending?.rules ?? [],
    scheduleOverrides: pending?.overrides ?? [],
    activityLog: doc.events,
  };
}

export async function installSpaceReader(page) {
  await page.addInitScript({
    content: `globalThis.readQuestSmoke = key => (${projectSpaceForSmoke.toString()})(JSON.parse(localStorage.getItem(key)))`,
  });
}
