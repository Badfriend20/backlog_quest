# Backlog Quest 3.0 — renovación incremental

Rama de desarrollo sin despliegue a producción. El esquema JSON sigue en 2 con extensiones opcionales. Los respaldos existentes mantienen su estructura, IDs y relaciones. No se publica información personal.

## Segundo corte

- Fase 0: rama separada y CI.
- Fase 1: compatibilidad canal/recurso, recuperación, previsualización de importación y bloqueo de escrituras si otra pestaña modifica el respaldo. Pendiente auditoría exhaustiva y resolución de conflictos por registro.
- Fase 2: componentes, tokens, tamaños táctiles, transiciones, movimiento reducido y paletas editables. Pendiente auditoría visual integral e iconografía consistente.
- Fase 3: navegación inferior, búsqueda global, historial de vistas y detalle, restauración básica de scroll. Pendiente validación de Back en Android y overlays anidados.
- Fase 4: detalle independiente, edición existente y acciones de misión, plan diario, filtros y layouts.
- Fase 5: matriz editable, movimiento directo de posición y arrastre HTML, vistas semanal y mensual dentro del horizonte configurado. Pendiente arrastre táctil y agenda mensual completa fuera del horizonte.
- Fase 6: estadísticas de historial, configuración por categoría y base para personalizar paletas. Pendiente gráficos y auditoría de todos los perfiles de vocabulario.
- Fase 7: comprobación manual de actualizaciones, manejo de foco y teclado en modales. Pendiente pruebas visuales, Android y modo offline real.
- Fase 8: objetivos por actividad, campos de texto personalizados, registro manual de sesiones reales y espacios independientes locales. Importación selectiva de actividades nuevas sin misiones ni bitácora, rechazando conflictos de IDs y catálogos. Pendiente fusión granular de registros existentes, temporizador, edición avanzada, renombrado y exportación conjunta de espacios.

## Decisiones

- Un espacio nuevo copia los catálogos y preferencias actuales; no copia actividades, historial o misiones. Los datos del espacio principal conservan la clave de almacenamiento anterior.
- Los campos de compatibilidad ausentes son sin restricciones y una lista vacía significa ningún recurso compatible.
- Los minutos registrados son reales y manuales, no se infieren de una planificación.
- La fusión selectiva conserva el destino y no reinterpreta relaciones conflictivas.
- Las pruebas automatizadas usan fixtures sintéticas. Validación del nuevo corte y revisión visual pendientes.
