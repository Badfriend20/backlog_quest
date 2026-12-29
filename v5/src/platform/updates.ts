import { registerSW } from "virtual:pwa-register";

const waitingMessage = "Hay una actualización lista.";
async function windowCount(worker: ServiceWorker): Promise<number | undefined> {
  return new Promise(resolve => {
    const channel = new MessageChannel();
    const finish = (count?: number) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(count);
    };
    const timer = setTimeout(() => finish(), 2000);
    channel.port1.onmessage = event =>
      finish(Number.isInteger(event.data?.count) ? event.data.count : undefined);
    try {
      worker.postMessage({ type: "BQ_COUNT_CLIENTS" }, [channel.port2]);
    } catch {
      finish();
    }
  });
}

export function setupUpdates(onStatus: (status: string) => void, canReload: () => boolean) {
  let registration: ServiceWorkerRegistration | undefined;
  let ready = false;
  let requested = false;
  const notifyReady = () => {
    ready = true;
    onStatus(waitingMessage + " Aplícala cuando termines de editar.");
  };
  const apply = registerSW({
    onNeedRefresh: notifyReady,
    onNeedReload() {
      // Another tab may have activated a worker. Never silently destroy a draft.
      if (requested && canReload() && !document.querySelector("dialog[open]"))
        window.location.reload();
      else onStatus("La nueva versión está activa. Guarda tus cambios y recarga la aplicación.");
    },
    onOfflineReady() {
      onStatus("Aplicación preparada para funcionar sin conexión.");
    },
    onRegisteredSW(_url, reg) {
      registration = reg;
      if (reg?.waiting) notifyReady();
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
        if (registration.waiting || ready) notifyReady();
        else onStatus("Búsqueda terminada; no hay una actualización lista todavía.");
      } catch {
        onStatus("No se pudo buscar actualizaciones. Comprueba tu conexión.");
      }
    },
    async apply() {
      if (!ready || !registration?.waiting || !registration.active) {
        onStatus("No hay una actualización lista para aplicar.");
        return;
      }
      if (!canReload() || document.querySelector("dialog[open]")) {
        onStatus(waitingMessage + " Termina o descarta el borrador antes de actualizar.");
        return;
      }
      // Activating workbox precache can invalidate old lazy chunks in other tabs.
      // Require exactly one window in this origin/scope before sending SKIP_WAITING.
      const count = await windowCount(registration.active);
      if (count !== 1) {
        onStatus(waitingMessage + " Cierra otras pestañas de Backlog Quest y vuelve a intentarlo.");
        return;
      }
      if (!canReload() || document.querySelector("dialog[open]")) {
        onStatus(waitingMessage + " Termina o descarta el borrador antes de actualizar.");
        return;
      }
      requested = true;
      await apply(true);
    },
  };
}
