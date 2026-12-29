import { useState } from "react";
import { Button, Field } from "./primitives";
import { readCoverFile } from "../platform/files";

export function coverSource(value?: string) {
  return value &&
    (/^https?:\/\//i.test(value) ||
      /^data:image\/(png|jpeg|webp|gif);base64,[a-z\d+/=]+$/i.test(value))
    ? value
    : undefined;
}
export function CoverField({
  value,
  onChange,
}: {
  value?: string;
  onChange: (value: string) => void;
}) {
  const [error, setError] = useState("");
  const local = value?.startsWith("data:");
  return (
    <div className="fields">
      <Field label="Portada (URL)">
        <input
          type="url"
          value={local ? "" : (value ?? "")}
          onChange={e => onChange(e.target.value)}
        />
      </Field>
      <Field
        label="Imagen local"
        hint="PNG, JPEG, WebP o GIF; hasta 1 MiB. Se incluye en el respaldo."
      >
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={async e => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              onChange(await readCoverFile(file));
              setError("");
            } catch (e) {
              setError(e instanceof Error ? e.message : "No se pudo leer la imagen.");
            }
          }}
        />
      </Field>
      {local && <small>Imagen local incluida en el borrador.</small>}
      {value && (
        <Button
          onClick={() => {
            onChange("");
            setError("");
          }}
        >
          Quitar portada
        </Button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
