import { useRef } from "react";
import { validCover } from "../../../shared/kernel/activityTools";
import { Button } from "../../../shared/ui";
import { ActivityCover } from "./ActivityCover";

export function CoverField({
  cover,
  onChange,
}: {
  cover?: string;
  onChange(value: string | undefined): void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const embedded = cover?.startsWith("data:image/");
  return (
    <div className="wide-field cover-field">
      <label>
        <span>URL de portada (opcional)</span>
        <input
          ref={input}
          value={embedded ? "" : (cover ?? "")}
          placeholder="https://..."
          onChange={event => {
            const value = event.target.value.trim();
            event.target.setCustomValidity(
              !value || validCover(value) ? "" : "Introduce una URL HTTPS válida."
            );
            onChange(value || undefined);
          }}
        />
        <small>
          Usa una URL directa HTTPS. Las imágenes externas requieren conexión y pueden dejar de
          estar disponibles.
        </small>
      </label>
      {embedded && <small>Portada incrustada en el respaldo.</small>}
      {cover && validCover(cover) && <ActivityCover key={cover} src={cover} />}
      {cover && (
        <Button
          size="compact"
          onClick={() => {
            input.current?.setCustomValidity("");
            onChange(undefined);
          }}
        >
          Quitar portada
        </Button>
      )}
    </div>
  );
}
