import { useState } from "react";
import type { SmartCollection, SmartCollectionFilters } from "../../../shared/kernel/quest";
import { saveSmartCollection } from "../../../shared/kernel/smartCollections";
import { Button, Disclosure, FormGrid, Icon } from "../../../shared/ui";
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
    <div className="smart-collections-panel">
      <p>
        Guarda los filtros actuales para reutilizarlos. Los resultados se actualizan con tu
        catálogo.
      </p>
      {items.length === 0 && (
        <p className="library-muted">Todavía no tienes colecciones guardadas.</p>
      )}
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
      <div className="smart-collection-actions">
        {current && (
          <>
            <Button variant="primary" fullWidth onClick={() => onApply(current.filters)}>
              <Icon name="check" size={16} /> Aplicar colección
            </Button>
            <Disclosure label="Administrar colección" icon="settings">
              <Button onClick={() => save(current.id, true)}>Renombrar colección</Button>
              <Button onClick={() => save(current.id)}>Actualizar con filtros actuales</Button>
              <Button
                onClick={() => {
                  if (
                    window.confirm(
                      "¿Eliminar esta colección guardada? No se eliminarán actividades."
                    )
                  ) {
                    onChange(items.filter(item => item.id !== selected));
                    select("");
                  }
                }}
              >
                Eliminar colección
              </Button>
            </Disclosure>
          </>
        )}
        <Button variant={current ? "ghost" : "primary"} fullWidth onClick={() => save()}>
          Guardar filtros como colección
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
