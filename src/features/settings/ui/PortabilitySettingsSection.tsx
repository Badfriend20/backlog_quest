import { useRef, useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import { Button, Eyebrow } from "../../../shared/ui";
import type { BacklogStorage } from "../../backlog";
import { SettingsCard } from "./SettingsStyles";
import { SelectiveImport } from "./SelectiveImport";
import { ExistingActivityMerge } from "./ExistingActivityMerge";
import { IntegrityReport } from "./IntegrityReport";
import { PartialExportSettings } from "./PartialExportSettings";
import { PartialImportSettings } from "./PartialImportSettings";
import { inspectIntegrity } from "../../../shared/kernel/integrity";

export function PortabilitySettingsSection({
  data,
  storage,
  onReplaceData,
}: {
  data: QuestData;
  storage: BacklogStorage;
  onReplaceData: (data: QuestData) => boolean | void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<{ name: string; data: QuestData }>();
  async function importFile(file: File | undefined) {
    if (!file) return;
    try {
      const imported = storage.parse(await file.text());
      setPending({ name: file.name, data: imported });
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo importar el archivo.");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }
  return (
    <SettingsCard>
      <div className="settings-block settings-card-header">
        <Eyebrow>PORTABILIDAD</Eyebrow>
        <h2>Importar y exportar</h2>
        <p>
          Guarda un respaldo completo de tus datos locales o importa uno existente. El JSON completo
          incluye actividades privadas.
        </p>
      </div>
      <section className="settings-block" aria-label="Respaldo completo">
        <h3>Respaldo completo</h3>
        <div className="button-stack">
          <Button variant="primary" onClick={() => storage.export(data)}>
            Exportar JSON
          </Button>
          <Button onClick={() => inputRef.current?.click()}>Importar JSON</Button>
          {storage.exportRecovery && (
            <Button
              onClick={() => {
                try {
                  storage.exportRecovery?.();
                  setError("");
                } catch (reason) {
                  setError(
                    reason instanceof Error ? reason.message : "No hay respaldo disponible."
                  );
                }
              }}
            >
              Descargar respaldo anterior
            </Button>
          )}
          <input
            ref={inputRef}
            data-testid="full-backup-input"
            hidden
            type="file"
            accept="application/json,.json"
            onChange={event => importFile(event.target.files?.[0])}
          />
        </div>
        {pending && (
          <section className="import-review settings-inset" aria-label="Revisar respaldo">
            <h3>{pending.name}</h3>
            <p>
              {pending.data.games.length} actividades · {pending.data.platforms.length} recursos ·{" "}
              {pending.data.missions.length} misiones
            </p>
            <IntegrityReport data={pending.data} />
            <p>Importar reemplaza la colección actual. Exporta un respaldo antes de continuar.</p>
            <SelectiveImport
              current={data}
              incoming={pending.data}
              onMerge={merged => {
                const saved = onReplaceData(merged);
                if (saved !== false) setPending(undefined);
                return saved;
              }}
            />
            <ExistingActivityMerge
              current={data}
              incoming={pending.data}
              onMerge={merged => {
                const saved = onReplaceData(merged);
                if (saved !== false) setPending(undefined);
                return saved;
              }}
            />
            <div className="button-stack">
              <Button onClick={() => storage.export(data)}>Respaldar datos actuales</Button>
              <Button onClick={() => setPending(undefined)}>Cancelar</Button>
              <Button
                variant="danger"
                disabled={inspectIntegrity(pending.data).some(issue => issue.severity === "error")}
                onClick={() => {
                  if (onReplaceData(pending.data) !== false) setPending(undefined);
                }}
              >
                Reemplazar datos
              </Button>
            </div>
          </section>
        )}
      </section>
      <PartialExportSettings data={data} />
      <PartialImportSettings data={data} storage={storage} onReplaceData={onReplaceData} />
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
    </SettingsCard>
  );
}
