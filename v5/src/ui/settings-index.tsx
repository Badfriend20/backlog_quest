import { useState } from "react";
import { Button, Field } from "./primitives";

const groups = [
  {
    id: "catalogs",
    label: "Relaciones y catálogos",
    keywords: "equipos dispositivos recursos plataformas entornos métodos compatibilidad",
    active: "space",
  },
  {
    id: "language",
    label: "Lenguaje del espacio",
    keywords: "vocabulario nombres prioridad etiquetas privacidad preferencias presentación",
    active: "space",
  },
  {
    id: "presets",
    label: "Plantillas",
    keywords: "preset reutilizar actividad acceso agenda",
    active: "space",
  },
  {
    id: "spaces",
    label: "Espacios",
    keywords: "crear renombrar duplicar archivar restaurar demostración eliminar vaciar",
    active: "always",
  },
  {
    id: "appearance",
    label: "Apariencia",
    keywords: "tema color contraste texto densidad movimiento",
    active: "space",
  },
  {
    id: "planning",
    label: "Planificación",
    keywords: "agenda rotación sugerencias pesos semana franjas perfiles aplazar",
    active: "planning",
  },
  {
    id: "goals",
    label: "Metas por periodo",
    keywords: "objetivo mensual anual minutos terminaciones sesiones",
    active: "goals",
  },
  {
    id: "capabilities",
    label: "Capacidades",
    keywords: "habilitar activar desactivar características",
    active: "space",
  },
  {
    id: "backup",
    label: "Datos y respaldo",
    keywords: "exportar importar json recuperación revisión almacenamiento",
    active: "always",
  },
  { id: "app", label: "Aplicación", keywords: "versión actualización recargar", active: "always" },
] as const;
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es");
export function SettingsIndex({
  hasSpace,
  planning,
  goals,
}: {
  hasSpace: boolean;
  planning: boolean;
  goals: boolean;
}) {
  const [query, setQuery] = useState("");
  const active = { always: true, space: hasSpace, planning, goals };
  const matches = groups.filter(
    g =>
      active[g.active] &&
      normalize(query)
        .trim()
        .split(/\s+/)
        .every(word => normalize(g.label + " " + g.keywords).includes(word))
  );
  return (
    <section className="panel">
      <Field label="Buscar en configuración">
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Ej. dispositivos, tema, respaldo"
        />
      </Field>
      <div className="actions" aria-label="Índice de configuración">
        {matches.map(g => (
          <Button
            key={g.id}
            onClick={() => {
              document.getElementById("settings-" + g.id)?.focus();
              document.getElementById("settings-" + g.id)?.scrollIntoView({ block: "start" });
            }}
          >
            {g.label}
          </Button>
        ))}
      </div>
      {!matches.length && <p role="status">No hay secciones que coincidan.</p>}
    </section>
  );
}
