# Backlog Quest 3.0 — renovación incremental

Renovación publicada como Backlog Quest 3.0.0 mediante el PR #1. El esquema JSON sigue en 2 con extensiones opcionales. Los datos personales no se incorporan al repositorio. El mantenimiento posterior sigue la política de [CONTEXT.md](../CONTEXT.md).

## Continuidad

El alcance histórico, estado comprobado y criterios de cierre se mantienen en
[V3_CHECKLIST.md](V3_CHECKLIST.md). Este documento conserva el resumen de implementación y
las decisiones de diseño; si hay diferencias, verificar el checklist y el código/CI actual.

## Estado por fase

Fase 1: implementación y validación completas en el commit `20f0374`. El migrador compilado se ejecutó localmente sobre ambos respaldos privados: 124 actividades, 159 modalidades, 47 recorridos, 10 misiones; orden e identificadores conservados, idempotencia y cero errores. Seis advertencias por reglas antiguas de misiones cerradas. 147 pruebas y CI técnico satisfactorio. Ver `V3_FASE_1.md`.

Fase 2: controles compartidos (iconos SVG, interruptores, segmentación, filtros responsivos), menú por teclado, cuatro paletas refinadas, contraste AA de texto y estados, controles táctiles y movimiento reducido. Regresión de siete vistas, cuatro temas y panel móvil en Chromium. 152 pruebas. Verificación técnica y navegación en Chromium aprobadas.

Fase 3: navegación plegable, vista compacta tablet, búsqueda global bajo demanda y atajo Ctrl/Cmd+K, acciones rápidas, estado de filtros por espacio y pestaña, desplazamiento por ruta y Back de modal y detalle. 152 pruebas y regresión de navegador aprobada.

Fase 4: catálogo, detalle y editor completados, filtros y paginación, creación rápida/avanzada, portadas locales, favoritos, archivo reversible, selección múltiple, duplicación sin historial, plantillas, validación de relaciones y protección de borradores. 163 pruebas en 38 archivos; CI técnico sin formateo automático y aceptación Chromium aprobados en `bc1715c`. Evidencia y continuidad en [V3_CHECKLIST.md](V3_CHECKLIST.md).

Fase 5: filtros avanzados persistentes en lista y recomendaciones, pesos configurables y desglose de rotación, simulación independiente, movimientos por grupos, recursos y canales con conteos y acceso filtrado, excepciones individuales, agenda y carga estimada, exportación ICS. 181 pruebas en 41 archivos, CI técnico de solo verificación y aceptación Chromium aprobados en `428e295`. Ver [V3_FASE_5.md](V3_FASE_5.md).

Fase 6: colecciones inteligentes, historial filtrado y agrupado, detalle de recorridos, estadísticas por periodo, CSV seguro, búsqueda de configuración, tema automático, múltiples temas con importación/exportación, densidad, tamaño de texto, movimiento reducido y adaptación de seis perfiles. 193 pruebas en 45 archivos; CI técnico de solo verificación y aceptación Chromium aprobados en `d3828e1`. Ver [V3_FASE_6.md](V3_FASE_6.md).

Fase 7: privacidad en Inicio y referencias, foco y navegación por teclado, aislamiento de modales, protección de borradores y errores de persistencia, actualización PWA, paginación de lista e historial y optimizaciones. 194 pruebas en 46 archivos; CI técnico sin formateo automático y aceptación Chromium aprobados en `a1cefc3`. 29 escaneos axe sin infracciones detectadas, 28 vistas sin desbordamiento, 1000 actividades y 3000 recorridos exportados. Auditoría local de ambos respaldos: cero errores, seis advertencias heredadas. Ver [V3_FASE_7.md](V3_FASE_7.md). Regresión automatizada definitiva aprobada; Android físico pendiente de aceptación.

Fase 8: expansiones funcionales y recuperación de espacios completadas; 209 pruebas y aceptación Chromium aprobadas. Ver [V3_FASE_8.md](V3_FASE_8.md).

Fase 9: versión 3.0.0, documentación, CI final y publicación aprobados. Ver [V3_CHECKLIST.md](V3_CHECKLIST.md) para evidencias y aceptación manual pendiente.

## Resumen de implementación

- Fase 0: rama separada, CI, documentación y pruebas de regresión.
- Fase 1: compatibilidad canal/recurso, recuperación, importación con revisión, protección contra pestañas obsoletas, deshacer hasta diez acciones y fusión explícita de campos.
- Fase 2: componentes, tokens, tamaños táctiles, iconos SVG de navegación, transiciones, movimiento reducido y paletas editables.
- Fase 3: navegación inferior, búsqueda global, Back de vistas y detalle, restauración de scroll y protección básica de borradores.
- Fase 4: detalle independiente, edición, acciones de misión, plan diario, filtros, lista y cuadrícula.
- Fase 5: matriz editable, movimiento directo, arrastre HTML y táctil mediante manejador, calendario mensual navegable fuera del horizonte, proyección de reglas activas.
- Fase 6: colecciones inteligentes, historial y estadísticas por periodo, CSV, buscador de configuración, tema automático y temas guardados, preferencias visuales y seis perfiles.
- Fase 7: actualizaciones manuales, foco y teclado en modales, pruebas de navegador en CI con seis ejemplos y viewport móvil, modo offline y capturas.
- Fase 8: campos tipados, progreso cuantificable, metas por periodo, sesiones registradas con temporizador, administración avanzada de espacios, exportaciones parciales y fusión explícita. Ver [V3_FASE_8.md](V3_FASE_8.md).

## Decisiones y límites

- Espacios nuevos copian catálogos/preferencias; el principal conserva su clave histórica. Los conjuntos se importan como espacios nuevos, nunca sobrescriben los actuales.
- Compatibilidad ausente: sin restricciones; lista vacía: ningún recurso.
- El calendario futuro proyecta reglas activas; no reconstruye historial pasado. Las horas registradas son reales, no estimadas.
- La fusión granular permite notas, etiquetas, objetivos, campos y sesiones, además de incorporar contenidos, modalidades y recorridos cerrados con validación explícita. No reasigna automáticamente agenda ni misiones existentes.
- Arrastre táctil desde el botón Mover y entre posiciones visibles; el movimiento directo y flechas siguen disponibles. Temporizador por actividad y espacio en la sesión del navegador, sin servicio de fondo.
- La regresión integral final está aprobada. Queda pendiente la aceptación física completa de Android/PWA instalada. La auditoría local de dos respaldos reales con el migrador actualizado no encontró errores ni nuevas advertencias. Los ejemplos públicos son sintéticos.
