import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import { inspectIntegrity } from "../../../shared/kernel/integrity";
import { Button } from "../../../shared/ui";
export function IntegrityReport({ data }: { data: QuestData }) {
  const issues = inspectIntegrity(data);
  const [open, setOpen] = useState(false);
  const errors = issues.filter(item => item.severity === "error").length;
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ schemaVersion: data.schemaVersion, issues }, null, 2)], {
        type: "application/json",
      })
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "backlog-quest-diagnostico.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section>
      <h3>Integridad de referencias</h3>
      <p>
        {errors} errores · {issues.length - errors} advertencias
      </p>
      <p>
        Las advertencias incluyen referencias históricas y selecciones incompatibles; no se corrigen
        ni eliminan automáticamente.
      </p>
      <Button onClick={() => setOpen(value => !value)} aria-expanded={open}>
        {open ? "Ocultar" : "Ver diagnóstico"}
      </Button>{" "}
      <Button onClick={download}>Descargar diagnóstico</Button>
      {open && (
        <ul>
          {issues.map((item, index) => (
            <li key={`${item.path}-${index}`}>
              <strong>{item.severity === "error" ? "Error" : "Advertencia"}:</strong> {item.path} ·{" "}
              {item.message}
            </li>
          ))}
          {!issues.length && <li>Sin incidencias detectadas.</li>}
        </ul>
      )}
    </section>
  );
}
