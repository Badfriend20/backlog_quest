import { useState } from "react";
import type { SmartCollection, SmartCollectionFilters } from "../../../shared/kernel/quest";
import { saveSmartCollection } from "../../../shared/kernel/smartCollections";
import { Button, CardSurface, FormGrid } from "../../../shared/ui";
export function SmartCollections({
  items,
  filters,
  onApply,
  onChange,
}: {
  items: SmartCollection[];
  filters: SmartCollectionFilters;
  onApply(filters: SmartCollectionFilters): void;
  onChange(items: SmartCollection[]): void;
}) {
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const current = items.find(item => item.id === selected);
  function select(id: string) {
    setSelected(id);
    setName(items.find(item => item.id === id)?.name ?? "");
    setError("");
  }
  function save(id?: string, renameOnly = false) {
    const next = saveSmartCollection(
      items,
      name,
      renameOnly && current ? current.filters : filters,
      id
    );
    if (!next) {
      setError("Usa un nombre único de 1 a 80 caracteres.");
      return;
    }
    onChange(next);
    setSelected(id ?? next.at(-1)!.id);
    setError("");
  }
  return (
    <CardSurface>
      <h3>Colecciones inteligentes</h3>
      <p>Guarda una consulta dinámica, no una copia de las actividades.</p>
      <FormGrid>
        <label>
          Colección guardada
          <select
            aria-label="Colección guardada"
            value={selected}
            onChange={e => select(e.target.value)}
          >
            <option value="">Nueva colección</option>
            {items.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nombre de colección
          <input maxLength={80} value={name} onChange={e => setName(e.target.value)} />
        </label>
      </FormGrid>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {current && (
          <>
            <Button onClick={() => onApply(current.filters)}>Aplicar colección</Button>
            <Button onClick={() => save(current.id, true)}>Renombrar colección</Button>
            <Button onClick={() => save(current.id)}>Actualizar con filtros actuales</Button>
            <Button
              onClick={() => {
                if (
                  window.confirm("¿Eliminar esta colección guardada? No se eliminarán actividades.")
                ) {
                  onChange(items.filter(item => item.id !== selected));
                  select("");
                }
              }}
            >
              Eliminar colección
            </Button>
          </>
        )}
        <Button variant="primary" onClick={() => save()}>
          Guardar filtros como colección
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
    </CardSurface>
  );
}
