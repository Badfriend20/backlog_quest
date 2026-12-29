import { useState } from "react";
import type { Capability, Profile, SpaceDocument } from "../domain/model";
import { profileCapabilities, profileNames } from "../application/commands";
import type { ImportPreview } from "../application/commands";
import { Button, Dialog, Field } from "./primitives";
import { profiles, labels } from "./labels";
type EditorProps = { busy: boolean; error: React.ReactNode; onClose: () => void };
export function NameEditor({
  title,
  initial,
  label,
  busy,
  error,
  onClose,
  onSave,
}: EditorProps & {
  title: string;
  initial: string;
  label: string;
  onSave: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(initial);
  return (
    <Dialog
      title={title}
      onClose={onClose}
      busy={busy}
      dirty={name !== initial}
      footer={
        <Button form="name-editor" type="submit" variant="primary" disabled={busy}>
          {busy ? "Guardando…" : "Guardar"}
        </Button>
      }
    >
      <form
        id="name-editor"
        onSubmit={e => {
          e.preventDefault();
          void onSave(name);
        }}
      >
        <Field label={label} hint="El único campo obligatorio.">
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            required
            aria-invalid={!name.trim() && !!error}
          />
        </Field>
        {error}
      </form>
    </Dialog>
  );
}
export function SpaceEditor({
  spaces,
  busy,
  error,
  onClose,
  onSave,
}: EditorProps & {
  spaces: SpaceDocument[];
  onSave: (
    name: string,
    p: Profile,
    c: Capability[],
    reuse?: SpaceDocument["catalogs"],
    settings?: SpaceDocument["settings"]
  ) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [profile, setProfile] = useState<Profile>("generic");
  const [caps, setCaps] = useState<Capability[]>([]);
  const [reuse, setReuse] = useState("");
  const [reuseSettings, setReuseSettings] = useState(false);
  return (
    <Dialog
      title="Crear espacio"
      onClose={onClose}
      busy={busy}
      dirty={!!name || profile !== "generic" || !!reuse || caps.length > 0}
      footer={
        <Button form="space-editor" type="submit" variant="primary" disabled={busy}>
          Crear espacio
        </Button>
      }
    >
      <form
        id="space-editor"
        onSubmit={e => {
          e.preventDefault();
          const origin = spaces.find(s => s.space.id === reuse);
          void onSave(
            name,
            profile,
            caps,
            origin?.catalogs,
            reuseSettings ? origin?.settings : undefined
          );
        }}
      >
        <Field label="Nombre">
          <input autoFocus required value={name} onChange={e => setName(e.target.value)} />
        </Field>
        <Field label="Perfil" hint="El perfil sugiere capacidades, no limita el contenido.">
          <select
            value={profile}
            onChange={e => {
              const p = e.target.value as Profile;
              setProfile(p);
              setCaps([...profileCapabilities[p]]);
            }}
          >
            {profiles.map(p => (
              <option key={p} value={p}>
                {profileNames[p]}
              </option>
            ))}
          </select>
        </Field>
        <fieldset>
          <legend>Capacidades</legend>
          {(Object.keys(labels) as Capability[]).map(c => (
            <label className="check" key={c}>
              <input
                type="checkbox"
                checked={caps.includes(c)}
                onChange={e => setCaps(e.target.checked ? [...caps, c] : caps.filter(x => x !== c))}
              />
              {labels[c]}
            </label>
          ))}
        </fieldset>
        {spaces.length > 0 && (
          <Field
            label="Catálogos de origen"
            hint="Se copian con identidades independientes; no se comparten actividades ni historial."
          >
            <select value={reuse} onChange={e => setReuse(e.target.value)}>
              <option value="">Empezar sin catálogos</option>
              {spaces.map(s => (
                <option key={s.space.id} value={s.space.id}>
                  {s.space.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {reuse && (
          <label className="check">
            <input
              type="checkbox"
              checked={reuseSettings}
              onChange={e => setReuseSettings(e.target.checked)}
            />
            Reusar también preferencias, vistas y plantillas (sin historial; prevalecen el perfil y
            capacidades elegidos)
          </label>
        )}
        {error}
      </form>
    </Dialog>
  );
}
export function CopyEditor({
  source,
  busy,
  error,
  onClose,
  onSave,
}: EditorProps & {
  source: SpaceDocument;
  onSave: (
    name: string,
    mode: "catalogs" | "configuration" | "withoutHistory" | "complete"
  ) => Promise<void>;
}) {
  const [name, setName] = useState(source.space.name + " (copia)");
  const [mode, setMode] = useState<"catalogs" | "configuration" | "withoutHistory" | "complete">(
    "catalogs"
  );
  return (
    <Dialog
      title="Duplicar espacio"
      busy={busy}
      dirty={true}
      onClose={onClose}
      footer={
        <Button form="copy-editor" type="submit" variant="primary" disabled={busy}>
          Duplicar
        </Button>
      }
    >
      <form
        id="copy-editor"
        onSubmit={e => {
          e.preventDefault();
          void onSave(name, mode);
        }}
      >
        <Field label="Nombre">
          <input value={name} required onChange={e => setName(e.target.value)} />
        </Field>
        <Field label="Contenido">
          <select value={mode} onChange={e => setMode(e.target.value as typeof mode)}>
            <option value="catalogs">Solo catálogos</option>
            <option value="configuration">Catálogos y configuración</option>
            <option value="withoutHistory">Biblioteca, Lista y configuración sin historial</option>
            <option value="complete">Todo, incluido historial y datos privados</option>
          </select>
        </Field>
        <p>Se creará un espacio independiente con IDs nuevos. El original no cambiará.</p>
        <p>
          {mode === "catalogs" || mode === "configuration"
            ? "0 actividades; "
            : source.activities.length + " actividades; "}
          {mode === "complete"
            ? source.activities.reduce((n, a) => n + a.executions.length, 0) +
              " ejecuciones y " +
              source.activities.reduce((n, a) => n + a.sessions.length, 0) +
              " sesiones; incluye datos privados."
            : "0 ejecuciones y sesiones. "}
          {mode === "withoutHistory"
            ? "Incluye datos privados de biblioteca, intenciones y asignaciones, no créditos, sesiones ni progreso."
            : ""}
        </p>
        {error}
      </form>
    </Dialog>
  );
}
export function ImportEditor({
  preview,
  busy,
  error,
  onClose,
  onSave,
}: EditorProps & {
  preview: ImportPreview;
  onSave: (mode: "copies" | "preserve" | "replace") => Promise<void>;
}) {
  const [mode, setMode] = useState<"copies" | "preserve" | "replace">(
    preview.collisions.length ? "copies" : "preserve"
  );
  const [confirm, setConfirm] = useState(false);
  return (
    <Dialog
      title="Revisar importación"
      busy={busy}
      onClose={onClose}
      footer={
        <Button
          variant={mode === "replace" ? "danger" : "primary"}
          disabled={busy || (mode === "replace" && !confirm)}
          onClick={() => void onSave(mode)}
        >
          Importar {preview.source.length} espacios
        </Button>
      }
    >
      <p>Contrato v6 validado. Los datos aún no han cambiado.</p>
      {preview.source.map(s => (
        <div className="preview-item" key={s.space.id}>
          <strong>{s.space.name}</strong>
          <small>
            {s.activities.length} actividades · {s.catalogs.resources.length} recursos{" "}
            {s.space.archived ? "· Archivado" : ""}{" "}
            {preview.collisions.includes(s.space.id) ? "· Ya existe" : ""}
          </small>
        </div>
      ))}
      <Field label="Acción">
        <select
          value={mode}
          onChange={e => {
            setMode(e.target.value as typeof mode);
            setConfirm(false);
          }}
        >
          <option value="preserve" disabled={!!preview.collisions.length}>
            Conservar identidades
          </option>
          <option value="copies">Crear copias independientes</option>
          {preview.collisions.length > 0 && (
            <option value="replace">Reemplazar espacios coincidentes</option>
          )}
        </select>
      </Field>
      {mode === "replace" && (
        <label className="check">
          <input type="checkbox" checked={confirm} onChange={e => setConfirm(e.target.checked)} />
          Confirmo reemplazar {preview.collisions.length} espacios; se guardará la revisión
          anterior.
        </label>
      )}
      {error}
    </Dialog>
  );
}
