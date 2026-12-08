# Backlog Quest 3.0 — renovación incremental

Rama de desarrollo, sin publicar a producción. El esquema JSON sigue en 2 con extensiones opcionales. Los datos personales no se incorporan al repositorio.

## Continuidad

El alcance detallado, estado comprobado, siguiente tarea y criterios de cierre se mantienen en
[V3_CHECKLIST.md](V3_CHECKLIST.md). Este documento conserva el resumen de implementación y
las decisiones de diseño; si hay diferencias, verificar el checklist y el código/CI actual.

## Estado por fase

Fase 1: implementación y validación completas en el commit `20f0374`. El migrador compilado se ejecutó localmente sobre ambos respaldos privados: 124 actividades, 159 modalidades, 47 recorridos, 10 misiones; orden e identificadores conservados, idempotencia y cero errores. Seis advertencias por reglas antiguas de misiones cerradas. 147 pruebas y CI técnico satisfactorio. Ver `V3_FASE_1.md`.

Fase 2: controles compartidos (iconos SVG, interruptores, segmentación, filtros responsivos), menú por teclado, cuatro paletas refinadas, contraste AA de texto y estados, controles táctiles y movimiento reducido. Regresión de siete vistas, cuatro temas y panel móvil en Chromium. 152 pruebas. Verificación técnica y navegación en Chromium aprobadas.

Fase 3: navegación plegable, vista compacta tablet, búsqueda global bajo demanda y atajo Ctrl/Cmd+K, acciones rápidas, estado de filtros por espacio y pestaña, desplazamiento por ruta y Back de modal y detalle. 152 pruebas y regresión de navegador aprobada.

## Tercer corte: implementación

- Fase 0: rama separada, CI, documentación y pruebas de regresión.
- Fase 1: compatibilidad canal/recurso, recuperación, importación con revisión, protección contra pestañas obsoletas, deshacer hasta diez acciones y fusión explícita de campos.
- Fase 2: componentes, tokens, tamaños táctiles, iconos SVG de navegación, transiciones, movimiento reducido y paletas editables.
- Fase 3: navegación inferior, búsqueda global, Back de vistas y detalle, restauración de scroll y protección básica de borradores.
- Fase 4: detalle independiente, edición, acciones de misión, plan diario, filtros, lista y cuadrícula.
- Fase 5: matriz editable, movimiento directo, arrastre HTML y táctil mediante manejador, calendario mensual navegable fuera del horizonte, proyección de reglas activas.
- Fase 6: estadísticas y gráficas de doce meses, configuración por categorías y personalización de paletas.
- Fase 7: actualizaciones manuales, foco y teclado en modales, pruebas de navegador en CI con seis ejemplos y viewport móvil, modo offline y capturas.
- Fase 8: objetivos, campos, sesiones registradas con temporizador y edición, espacios independientes con renombrado y exportación/importación conjunta, importación selectiva y fusión de campos seguros.

## Decisiones y límites

- Espacios nuevos copian catálogos/preferencias; el principal conserva su clave histórica. Los conjuntos se importan como espacios nuevos, nunca sobrescriben los actuales.
- Compatibilidad ausente: sin restricciones; lista vacía: ningún recurso.
- El calendario futuro proyecta reglas activas; no reconstruye historial pasado. Las horas registradas son reales, no estimadas.
- La fusión granular permite notas, etiquetas, objetivos, campos y sesiones. No fusiona automáticamente modalidades, recorridos, agenda o misiones existentes, para evitar romper relaciones.
- Arrastre táctil desde el botón Mover y entre posiciones visibles; el movimiento directo y flechas siguen disponibles. Temporizador por actividad y espacio en la sesión del navegador, sin servicio de fondo.
- Queda pendiente verificar la ejecución del nuevo CI, revisar las capturas y probar manualmente Android/PWA instalada y el respaldo privado. Los ejemplos públicos son sintéticos.
- Las ampliaciones opcionales de la propuesta (plantillas, portadas, campos tipados, objetivos por periodo, ajustes avanzados de rotación, edición masiva y exportación por catálogo, entre otras) requieren definición y validación adicional; no se consideran implementadas por el hecho de abordar todas las fases.
