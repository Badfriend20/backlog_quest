import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import {
  downloadPartial,
  exportPartial,
  type PartialBundle,
  type PartialKind,
} from "../../../shared/kernel/partialExport";
import { Button, CheckRow } from "../../../shared/ui";

export function PartialExportSettings({ data }: { data: QuestData }) {
  const [kind, setKind] = useState<PartialKind>("activities");
  const [id, setId] = useState("");
  const [includePrivate, setIncludePrivate] = useState(false);
  const [preview, setPreview] = useState<PartialBundle>();
  const [error, setError] = useState("");
  const visible = data.games.filter(game => includePrivate || !game.private);
  function reset() {
    setPreview(undefined);
    setError("");
  }
  function prepare() {
    try {
      setPreview(exportPartial(data, kind, id, includePrivate));
      setError("");
    } catch (reason) {
      setPreview(undefined);
      setError(reason instanceof Error ? reason.message : "No se pudo preparar la exportación.");
    }
  }
  return (
    <section className="settings-block">
      <h3>Exportaciones parciales</h3>
      <p>Solo se incluye la información necesaria para el tipo de archivo elegido.</p>
      <label>
        Tipo de exportación parcial
        <select
          aria-label="Tipo de exportación parcial"
          value={kind}
          onChange={event => {
            setKind(event.target.value as PartialKind);
            reset();
          }}
        >
          <option value="activities">Actividad y dependencias</option>
          <option value="catalogs">Catálogos y recursos</option>
          <option value="settings">Configuración general</option>
        </select>
      </label>
      {kind === "activities" && (
        <>
          <CheckRow>
            <input
              type="checkbox"
              checked={includePrivate}
              onChange={event => {
                setIncludePrivate(event.target.checked);
                setId("");
                reset();
              }}
            />
            <span>Autorizar actividades privadas en la exportación parcial</span>
          </CheckRow>
          <label>
            Actividad a exportar
            <select
              aria-label="Actividad a exportar"
              value={id}
              onChange={event => {
                setId(event.target.value);
                reset();
              }}
            >
              <option value="">Seleccionar</option>
              {visible.map(game => (
                <option key={game.id} value={game.id}>
                  {game.title}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <Button disabled={kind === "activities" && !id} onClick={prepare}>
        Preparar exportación parcial
      </Button>
      {preview && (
        <section className="settings-inset" aria-label="Vista previa de exportación parcial">
          <h4>Vista previa de exportación</h4>
          {preview.kind === "activities" && (
            <>
              <p>{preview.activities.length} actividades, incluidas dependencias transitivas.</p>
              <ul>
                {preview.activities.map(game => (
                  <li key={game.id}>{game.title}</li>
                ))}
              </ul>
              <p>
                Incluye recorridos, campos, sesiones y catálogos necesarios; no misiones ni agenda.
              </p>
            </>
          )}
          {preview.kind === "catalogs" && (
            <p>
              {preview.catalogs.channels.length} canales y {preview.catalogs.resources.length}{" "}
              recursos. Incluye notas de recursos, no actividades.
            </p>
          )}
          {preview.kind === "settings" && (
            <p>
              {Object.keys(preview.preferences).length} opciones generales. Excluye plantillas,
              filtros guardados, objetivos y referencias a actividades.
            </p>
          )}
          <Button onClick={() => downloadPartial(preview)}>Descargar exportación parcial</Button>
          <Button onClick={reset}>Cancelar exportación parcial</Button>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
