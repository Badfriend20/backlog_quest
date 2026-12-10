import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../../backlog";
import {
  parsePartial,
  partialImportCandidate,
  type PartialBundle,
} from "../../../shared/kernel/partialExport";
import { mergePortableCatalogs } from "../../../shared/kernel/portableCatalogs";
import { inspectIntegrity } from "../../../shared/kernel/integrity";
import { themeContrastIssues } from "../../../shared/kernel/themePreferences";
import { Button } from "../../../shared/ui";
import { SelectiveImport } from "./SelectiveImport";
import { ExistingActivityMerge } from "./ExistingActivityMerge";
import { IntegrityReport } from "./IntegrityReport";

export function PartialImportSettings({
  data,
  storage,
  onReplaceData,
}: {
  data: QuestData;
  storage: BacklogStorage;
  onReplaceData(data: QuestData): boolean | void;
}) {
  const [pending, setPending] = useState<{ bundle: PartialBundle; candidate: QuestData }>();
  const [error, setError] = useState("");

  function prepare(bundle: PartialBundle): QuestData {
    if (bundle.kind === "settings") {
      const normalized = storage.parse(
        JSON.stringify({ ...data, preferences: { ...data.preferences, ...bundle.preferences } })
      );
      return { ...data, preferences: normalized.preferences };
    }
    const incoming = storage.parse(JSON.stringify(partialImportCandidate(data, bundle)));
    if (inspectIntegrity(incoming).some(issue => issue.severity === "error"))
      throw new Error("La exportación parcial contiene referencias inválidas.");
    return bundle.kind === "catalogs" ? mergePortableCatalogs(data, incoming) : incoming;
  }

  function apply(next: QuestData) {
    const saved = onReplaceData(next);
    if (saved !== false) setPending(undefined);
    return saved;
  }

  function applyCatalogOrSettings() {
    if (!pending) return;
    try {
      const candidate = prepare(pending.bundle);
      if (
        pending.bundle.kind === "settings" &&
        candidate.preferences.theme === "custom" &&
        themeContrastIssues(candidate.preferences.customTheme).length &&
        !window.confirm("El tema tiene avisos de contraste. ¿Aplicar de todos modos?")
      )
        return;
      apply(candidate);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo aplicar la exportación.");
    }
  }

  return (
    <section className="settings-block">
      <h3>Importar exportación parcial</h3>
      <label>
        Archivo parcial JSON
        <input
          type="file"
          accept="application/json,.json"
          onChange={async event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            try {
              const bundle = parsePartial(await file.text());
              setPending({ bundle, candidate: prepare(bundle) });
              setError("");
            } catch (reason) {
              setPending(undefined);
              setError(reason instanceof Error ? reason.message : "Archivo parcial inválido.");
            }
          }}
        />
      </label>
      {pending && (
        <section className="settings-inset" aria-label="Vista previa de importación parcial">
          <h4>Revisar exportación parcial</h4>
          {pending.bundle.kind === "activities" ? (
            <>
              <IntegrityReport data={pending.candidate} />
              <SelectiveImport current={data} incoming={pending.candidate} onMerge={apply} />
              <ExistingActivityMerge current={data} incoming={pending.candidate} onMerge={apply} />
            </>
          ) : (
            <>
              <p>
                {pending.bundle.kind === "catalogs"
                  ? "Agrega catálogos nuevos sin reemplazar coincidencias. Los conflictos se rechazan."
                  : "Aplica solo opciones generales del archivo. No reemplaza actividades ni historial."}
              </p>
              <details>
                <summary>Ver contenido que se aplicará</summary>
                <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                  {JSON.stringify(pending.bundle, null, 2)}
                </pre>
              </details>
              <Button onClick={applyCatalogOrSettings}>Aplicar exportación parcial</Button>
            </>
          )}
          <Button onClick={() => setPending(undefined)}>Cancelar importación parcial</Button>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
