import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../../backlog";
import { Button, Eyebrow } from "../../../shared/ui";
import { SettingsCard } from "./SettingsStyles";
import { IntegrityReport } from "./IntegrityReport";
import { inspectIntegrity } from "../../../shared/kernel/integrity";
export function RecoverySettings({
  data,
  storage,
  onReplaceData,
}: {
  data: QuestData;
  storage: BacklogStorage;
  onReplaceData(data: QuestData): boolean | void;
}) {
  const [previous, setPrevious] = useState<QuestData>();
  const [error, setError] = useState("");
  return (
    <SettingsCard>
      <Eyebrow>RECUPERACIÓN</Eyebrow>
      <h2>Centro de recuperación</h2>
      <IntegrityReport data={data} />
      {storage.readRecovery && (
        <Button
          onClick={() => {
            try {
              setPrevious(storage.readRecovery?.());
              setError("");
            } catch (reason) {
              setError(reason instanceof Error ? reason.message : "No se pudo leer el respaldo.");
            }
          }}
        >
          Revisar respaldo anterior
        </Button>
      )}
      {previous && (
        <section className="settings-inset">
          <p>
            {previous.meta.updatedAt} · {previous.games.length} actividades
          </p>
          <IntegrityReport data={previous} />
          <Button onClick={() => setPrevious(undefined)}>Cancelar</Button>{" "}
          <Button
            variant="danger"
            disabled={inspectIntegrity(previous).some(issue => issue.severity === "error")}
            onClick={() => {
              if (
                window.confirm(
                  "¿Restaurar el respaldo anterior? Se reemplazarán los datos del espacio actual."
                ) &&
                onReplaceData(previous) !== false
              )
                setPrevious(undefined);
            }}
          >
            Restaurar respaldo anterior
          </Button>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
    </SettingsCard>
  );
}
