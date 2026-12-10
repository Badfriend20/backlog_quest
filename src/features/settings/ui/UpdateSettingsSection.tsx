import { useState } from "react";
import { Button, Eyebrow, Icon } from "../../../shared/ui";
import { SettingsCard } from "./SettingsStyles";

export function UpdateSettingsSection() {
  const [status, setStatus] = useState("");
  const [checking, setChecking] = useState(false);

  async function checkUpdate() {
    setChecking(true);
    setStatus("Comprobando actualizaciones…");
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      if (!registration) {
        setStatus("No hay un servicio de actualización registrado.");
        return;
      }
      await registration.update();
      setStatus(
        registration.waiting
          ? "Actualización lista. Utiliza el aviso de actualización."
          : "Comprobación realizada. Si hay una nueva versión aparecerá el aviso."
      );
    } catch {
      setStatus("No se pudo comprobar la actualización. Revisa tu conexión.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <SettingsCard className="update-settings">
      <Eyebrow>APLICACIÓN</Eyebrow>
      <h2>Actualizaciones</h2>
      <p>Comprueba si hay una nueva versión de Backlog Quest sin borrar tus datos locales.</p>
      <Button fullWidth disabled={checking} onClick={() => void checkUpdate()}>
        <Icon name="repeat" size={18} />
        {checking ? "Comprobando…" : "Buscar actualizaciones"}
      </Button>
      {status && <output aria-live="polite">{status}</output>}
    </SettingsCard>
  );
}
