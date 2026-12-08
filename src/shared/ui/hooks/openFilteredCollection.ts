export function openFilteredCollection(filter: { channel?: string; resource?: string }) {
  try {
    const workspace = sessionStorage.getItem("backlog-quest:active-workspace:v1") ?? "default";
    const prefix = `backlog-quest:view:${workspace}:library:`;
    const values = {
      query: "",
      status: "Todos",
      priority: "Todas",
      device: filter.resource ?? "Todos",
      channel: filter.channel ?? "Todos",
      favorite: false,
      archived: false,
      tag: "",
      content: "",
    };
    for (const [key, value] of Object.entries(values))
      sessionStorage.setItem(prefix + key, JSON.stringify(value));
  } catch {
    /* Optional UI state. */
  }
}
