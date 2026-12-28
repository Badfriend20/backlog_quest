import { registerSW } from "virtual:pwa-register";
export function setupUpdates(onStatus: (status: string) => void) {
  let registration: ServiceWorkerRegistration | undefined;
  let ready = false;
  const apply = registerSW({
    onNeedRefresh() {
      ready = true;
      onStatus("Hay una actualización lista. Aplícala cuando termines de editar.");
    },
    onOfflineReady() {
      onStatus("Aplicación preparada para funcionar sin conexión.");
    },
    onRegisteredSW(_url, reg) {
      registration = reg;
    },
    onRegisterError() {
      onStatus("No se pudo activar el modo sin conexión.");
    },
  });
  return {
    async check() {
      if (!registration) {
        onStatus("Las actualizaciones se verifican en la versión instalada/publicada.");
        return;
      }
      try {
        await registration.update();
        if (!ready) onStatus("Búsqueda terminada; no hay una actualización lista todavía.");
      } catch {
        onStatus("No se pudo buscar actualizaciones. Comprueba tu conexión.");
      }
    },
    async apply() {
      if (ready) await apply(true);
      else onStatus("No hay una actualización lista para aplicar.");
    },
  };
}
