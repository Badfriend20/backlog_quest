import { normalize } from "../../../shared/kernel/questSelectors";
export const SETTINGS_OPTIONS = [
  {
    id: "themes",
    category: "appearance",
    label: "Apariencia y temas",
    description: "Temas y colores",
    keywords:
      "automático sistema oscuro claro colores paleta contraste importar exportar tema personalizado",
  },
  {
    id: "vocabulary",
    category: "catalogs",
    label: "Vocabulario",
    description: "Nombres y tipo de actividad",
    keywords: "tipo actividad juego libro curso proyecto términos singular plural personalizado",
  },
  {
    id: "ownership",
    category: "catalogs",
    label: "Formas de acceso",
    description: "Compras, licencias y préstamos",
    keywords: "propiedad licencia etiquetas ocultar compra préstamo",
  },
  {
    id: "channels",
    category: "catalogs",
    label: "Canales y compatibilidad",
    description: "Plataformas y dispositivos compatibles",
    keywords: "plataformas formatos recursos dispositivos catálogo activo",
  },
  {
    id: "slots",
    category: "plan",
    label: "Franjas y perfiles",
    description: "Horarios y perfiles",
    keywords: "día noche mañana tarde horarios",
  },
  {
    id: "queue",
    category: "plan",
    label: "Lista y rotación",
    description: "Sugerencias y aplazamiento",
    keywords: "sugerencias posición aplazar prioridad recomendaciones",
  },
  {
    id: "goals",
    category: "plan",
    label: "Objetivos mensuales y anuales",
    description: "Metas de progreso",
    keywords: "metas periodo progreso sesiones minutos terminaciones",
  },
  {
    id: "calendar",
    category: "plan",
    label: "Calendario",
    description: "Primer día de la semana",
    keywords: "primer día lunes domingo agenda planificación",
  },
  {
    id: "interface",
    category: "appearance",
    label: "Presentación",
    description: "Texto, tarjetas, movimiento y privacidad",
    keywords:
      "densidad compacto tarjetas texto tamaño fuente movimiento animaciones privacidad tooltips confirmaciones",
  },
  {
    id: "updates",
    category: "app",
    label: "Actualizaciones",
    description: "Comprobar si hay una nueva versión",
    keywords: "PWA versión comprobar buscar actualización actualizar service worker",
  },
  {
    id: "examples",
    category: "advanced",
    label: "Ejemplos y demostración",
    description: "Explorar datos de demostración",
    keywords: "demo datos prueba perfiles",
  },
  {
    id: "portability",
    category: "data",
    label: "Importar y exportar respaldo",
    description: "Copias completas y parciales en JSON",
    keywords: "JSON copia seguridad fusión selectiva",
  },
  {
    id: "workspaces",
    category: "data",
    label: "Espacios independientes",
    description: "Crear, cambiar y administrar espacios",
    keywords: "espacio perfil renombrar importar exportar",
  },
  {
    id: "storage",
    category: "app",
    label: "Almacenamiento",
    description: "Información de los datos locales",
    keywords: "datos locales tamaño espacio",
  },
  {
    id: "recovery",
    category: "advanced",
    label: "Recuperación",
    description: "Diagnóstico y respaldo anterior",
    keywords: "respaldo anterior corrupción diagnóstico",
  },
  {
    id: "danger",
    category: "advanced",
    label: "Restablecer datos",
    description: "Restaurar el respaldo inicial",
    keywords: "borrar eliminar reiniciar peligro",
  },
] as const;
export function searchSettings(query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return words.length
    ? SETTINGS_OPTIONS.filter(option =>
        words.every(word =>
          normalize(option.label + " " + option.description + " " + option.keywords).includes(word)
        )
      )
    : [];
}
