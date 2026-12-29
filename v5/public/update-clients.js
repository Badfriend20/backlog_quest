// This runs in the active service worker. Only count window clients in its
// own scope; do not inspect or transmit their URLs or application data.
self.addEventListener("message", event => {
  if (event.data?.type !== "BQ_COUNT_CLIENTS" || !event.ports[0]) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => {
      event.ports[0].postMessage({
        count: clients.filter(client => client.url.startsWith(self.registration.scope)).length,
      });
    })
  );
});
