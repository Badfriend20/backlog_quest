import { useState } from "react";
import styled from "styled-components";
import type { Activity } from "../../../shared/kernel/quest";
import { validCover } from "../../../shared/kernel/activityTools";
import { Button, CardSurface } from "../../../shared/ui";
const ManagementActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  label {
    display: grid;
    gap: 6px;
    flex: 1 1 100%;
    min-width: 0;
  }
  input {
    max-width: 100%;
  }
`;
async function readCover(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10_000_000)
    throw Error("Usa una imagen JPG, PNG o WebP de hasta 10 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw Error("No se pudo procesar la imagen.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/webp", 0.65);
    if (!validCover(result)) throw Error("La imagen comprimida sigue siendo demasiado grande.");
    return result;
  } finally {
    bitmap.close();
  }
}
export function ActivityManagement({
  game,
  active,
  onSave,
  onDuplicate,
  onCover,
}: {
  game: Activity;
  active: boolean;
  onSave(game: Activity): void;
  onDuplicate?(): void;
  onCover?(cover: string | undefined): void;
}) {
  const [error, setError] = useState("");
  return (
    <CardSurface>
      <h3>Administrar actividad</h3>
      <ManagementActions>
        <Button
          aria-pressed={Boolean(game.favorite)}
          onClick={() => onSave({ ...game, favorite: !game.favorite })}
        >
          {game.favorite ? "Quitar favorito" : "Marcar favorito"}
        </Button>
        <Button disabled={active} onClick={() => onSave({ ...game, archived: !game.archived })}>
          {game.archived ? "Restaurar del archivo" : "Archivar"}
        </Button>
        {onDuplicate && <Button onClick={onDuplicate}>Duplicar sin historial</Button>}
        <label>
          Portada local
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async e => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const cover = await readCover(file);
                if (onCover) onCover(cover);
                else onSave({ ...game, cover });
                setError("");
              } catch (err) {
                setError(err instanceof Error ? err.message : "No se pudo cargar la portada.");
              }
            }}
          />
        </label>
        {game.cover && (
          <Button
            onClick={() => {
              if (onCover) onCover(undefined);
              else onSave({ ...game, cover: undefined });
            }}
          >
            Quitar portada
          </Button>
        )}
      </ManagementActions>
      {active && <p>Cierra o pausa la misión antes de archivar.</p>}
      {error && <p role="alert">{error}</p>}
    </CardSurface>
  );
}
