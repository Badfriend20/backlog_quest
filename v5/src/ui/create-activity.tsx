import { useState } from "react";
import type { SpaceDocument } from "../domain/model";
import { Button, Dialog, Field } from "./primitives";
export function CreateActivityEditor({
  space,
  title,
  busy,
  error,
  onClose,
  onSave,
}: {
  space: SpaceDocument;
  title: string;
  busy: boolean;
  error: React.ReactNode;
  onClose: () => void;
  onSave: (name: string, preset?: string) => Promise<void>;
}) {
  const [name, setName] = useState(""),
    [preset, setPreset] = useState("");
  return (
    <Dialog
      title={title}
      busy={busy}
      dirty={!!name || !!preset}
      onClose={onClose}
      footer={
        <Button disabled={busy} type="submit" form="create-activity" variant="primary">
          Guardar
        </Button>
      }
    >
      <form
        id="create-activity"
        onSubmit={e => {
          e.preventDefault();
          void onSave(name, preset || undefined);
        }}
      >
        <Field label="Título" hint="El único campo obligatorio.">
          <input required value={name} onChange={e => setName(e.target.value)} />
        </Field>
        {space.settings.presets?.activities?.length ? (
          <Field label="Plantilla opcional">
            <select value={preset} onChange={e => setPreset(e.target.value)}>
              <option value="">Sin plantilla</option>
              {space.settings.presets.activities.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        {error}
      </form>
    </Dialog>
  );
}
