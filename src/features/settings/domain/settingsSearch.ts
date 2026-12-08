import { normalize } from "../../../shared/kernel/questSelectors";
export const SETTINGS_OPTIONS = [
  {
    id: "themes",
    category: "appearance",
    label: "Apariencia y temas",
    keywords:
      "automático sistema oscuro claro colores paleta contraste importar exportar tema personalizado",
  },
  {
    id: "vocabulary",
    category: "catalogs",
    label: "Vocabulario",
    keywords: "tipo actividad juego libro curso proyecto términos singular plural personalizado",
  },
  {
    id: "ownership",
    category: "catalogs",
    label: "Formas de acceso",
    keywords: "propiedad licencia etiquetas ocultar compra préstamo",
  },
  {
    id: "channels",
    category: "catalogs",
    label: "Canales y compatibilidad",
    keywords: "plataformas formatos recursos dispositivos catálogo activo",
  },
  {
    id: "slots",
    category: "plan",
    label: "Franjas y perfiles",
    keywords: "día noche mañana tarde horarios",
  },
  {
    id: "queue",
    category: "plan",
    label: "Lista y rotación",
    keywords: "sugerencias posición aplazar prioridad recomendaciones",
  },
  {
    id: "goals",
    category: "plan",
    label: "Objetivos mensuales y anuales",
    keywords: "metas periodo progreso sesiones minutos terminaciones",
  },
  {
    id: "calendar",
    category: "plan",
    label: "Calendario",
    keywords: "semanas primer día lunes domingo agenda planificación",
  },
  {
    id: "interface",
    category: "interface",
    label: "Presentación",
    keywords:
      "densidad compacto tarjetas texto tamaño fuente movimiento animaciones privacidad tooltips confirmaciones",
  },
  {
    id: "updates",
    category: "interface",
    label: "Actualizaciones",
    keywords: "PWA versión comprobar service worker",
  },
  {
    id: "examples",
    category: "data",
    label: "Ejemplos y demostración",
    keywords: "demo datos prueba perfiles",
  },
  {
    id: "portability",
    category: "data",
    label: "Importar y exportar respaldo",
    keywords: "JSON copia seguridad fusión selectiva",
  },
  {
    id: "workspaces",
    category: "data",
    label: "Espacios independientes",
    keywords: "espacio perfil renombrar importar exportar",
  },
  {
    id: "storage",
    category: "data",
    label: "Almacenamiento",
    keywords: "datos locales tamaño espacio",
  },
  {
    id: "recovery",
    category: "data",
    label: "Recuperación",
    keywords: "respaldo anterior corrupción diagnóstico",
  },
  {
    id: "danger",
    category: "data",
    label: "Restablecer datos",
    keywords: "borrar eliminar reiniciar peligro",
  },
] as const;
export function searchSettings(query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return words.length
    ? SETTINGS_OPTIONS.filter(option =>
        words.every(word => normalize(option.label + " " + option.keywords).includes(word))
      )
    : [];
}
