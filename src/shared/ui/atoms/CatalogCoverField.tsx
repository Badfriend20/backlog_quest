import { validCover } from "../../kernel/activityTools";
import { EntityThumbnail } from "./EntityThumbnail";

export function CatalogCoverField({
  cover,
  onChange,
}: {
  cover?: string;
  onChange(value: string | undefined): void;
}) {
  return (
    <label className="wide-field">
      <span>URL de imagen (opcional)</span>
      <input
        value={cover ?? ""}
        placeholder="https://..."
        onChange={event => {
          const value = event.target.value.trim();
          event.target.setCustomValidity(
            !value || validCover(value) ? "" : "Introduce una URL HTTPS válida."
          );
          onChange(value || undefined);
        }}
      />
      <EntityThumbnail src={cover} kind="resource" size="large" />
      <small>Usa una URL directa HTTPS. Si falla, se mostrará un icono.</small>
    </label>
  );
}
