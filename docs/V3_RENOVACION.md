# Backlog Quest 3.0 — renovación incremental

Rama de desarrollo, sin despliegue a producción. La versión sigue siendo 2.6.0 hasta finalizar las verificaciones. El esquema JSON permanece en 2; los canales pueden añadir `compatibleResourceIds`. Ausencia equivale a sin restricciones; `[]` significa ningún recurso compatible. Las relaciones por copia se conservan como subconjunto independiente.

## Estado de implementación (pendiente de ejecución de pruebas)

- Fase 0: rama separada y plan.
- Fase 1: relación editable desde canales y recursos, filtros, validación de misiones, protección parcial del historial, respaldo anterior y vista previa de importación. Pendientes auditoría exhaustiva de migraciones, conflictos entre pestañas y deshacer granular.
- Fase 2: tarjetas, botones, áreas táctiles, tokens, animaciones CSS y reduced motion. Pendiente sistema visual completo, iconografía, componentes avanzados.
- Fase 3: navegación inferior y menú secundario. Pendientes historial jerárquico, scroll y búsqueda global.
- Fase 4: plan de hoy en inicio, colección con filtros relacionados y dos layouts, ajustes de editores y misiones. Pendiente pantalla de detalle independiente y flujo completo de edición.
- Fase 5: búsquedas de lista y recursos, selector de vista manual/sugerida, compatibilidad en rotación, navegación semanal. Pendientes arrastre, matriz, agenda mensual y edición avanzada.
- Fase 6: historial móvil, filtros, configuración por categorías y correcciones de términos. Pendientes estadísticas, editor de temas y auditoría completa de vocabulario.
- Fase 7: comprobación manual de actualizaciones, protección básica contra recarga con diálogo, estilos responsive. Pendientes pruebas visuales, foco de modales, comportamiento Back, offline y dispositivos.
- Fase 8: espacios independientes, objetivos, campos personalizados, sesiones reales, importación selectiva y fusión: no implementados; necesitan diseño de dominio y pruebas.

Los respaldos personales se mantienen fuera del repositorio. Los tests incorporados utilizan fixtures sintéticas.
