# Backlog Quest 3.0 — checklist maestro de renovación

## Cómo retomar el trabajo en otro chat

Este archivo es la fuente de verdad del alcance y del siguiente paso de la renovación. Leerlo junto con `CONTEXT.md`, `docs/V3_RENOVACION.md` y el código de la rama `v3-renovacion`. El usuario aprobó el alcance completo y el rediseño profundo; el cierre de cada fase se realiza de forma independiente. La instrucción más reciente del usuario es terminar solo la fase solicitada y detenerse antes de empezar la siguiente, hasta recibir su autorización. Priorizar terminar una fase antes de repartir avances entre varias. No reducir el alcance para declarar terminado el trabajo.

- `[x]`: implementación comprobada en el alcance indicado. No implica que todos los casos de una fase estén validados.
- `[ ]`: pendiente, parcial o aún no verificado. Un elemento implementado sin prueba específica se identifica como tal.
- Una fase se cierra cuando se completan sus criterios, se documentan límites y se comprueban las regresiones pertinentes.
- Mantener este checklist actualizado en el mismo commit que cierre cada tarea, con referencia a evidencia o pruebas.
- Los commits intermedios son puntos de control, no entregas finales. Continuar mientras haya capacidad real de ejecución. Si hay un bloqueo, documentar exactamente qué falta, dónde y cómo reproducirlo.
- No hacer merge a `main` ni publicar sin aprobación expresa. No subir respaldos personales, datos de usuario ni capturas que los contengan.
- Conservar el esquema JSON 2 mediante extensiones opcionales compatibles; documentar cualquier cambio incompatible antes de introducirlo.
- Mantener React, TypeScript, Styled Components, límites de features/kernel compartido y Atomic Design conforme a la arquitectura existente. No desactivar reglas para conseguir un CI verde.

## Punto de continuación — 2026-12-08

Rama: `v3-renovacion`. PR borrador: [#1](https://github.com/Badfriend20/backlog_quest/pull/1).
Último corte con validación técnica completa y auditoría privada: `c13ad5d2b971c69c42beb15f1a241589741d29ca`. Los cambios posteriores no modifican el migrador.
Fases 0–6: cerradas en su alcance registrado. Fase 7: validación automatizada del corte actual aprobada; cierre integral pendiente de fase 8 y prueba manual en Android físico. Fase 8: implementación y aceptación Chromium aprobadas; 209/209 pruebas unitarias; CI técnico final aprobado. El usuario indicó que las pruebas físicas se realizarán después del merge en GitHub Pages.

**Fases 7–8: cierre automatizado aprobado; fase 9 en ejecución.** Las pruebas manuales en Android físico se trasladan a la validación posterior a publicación en GitHub Pages, por indicación del usuario; no constituyen un bloqueo del cierre de desarrollo. Auditoría local del migrador repetida en los respaldos del 23 de octubre y 8 de diciembre; ver [V3_FASE_8.md](V3_FASE_8.md). No declarar aprobada la instalación en Android físico hasta realizar el guion manual documentado.

- [Validación técnica fase 7](https://github.com/Badfriend20/backlog_quest/actions/runs/48150060572): 194/194 pruebas en 46 archivos; compilación, arquitectura, texto, ESLint y Prettier sin formateo automático.
- [Aceptación Chromium fase 7](https://github.com/Badfriend20/backlog_quest/actions/runs/48150060541): 29 comprobaciones axe sin infracciones detectadas, 28 vistas sin desbordamiento, 1000 actividades, CSV completo de 3000 recorridos, privacidad, actualización real de service worker y protección de datos aprobadas. Ver [V3_FASE_7.md](V3_FASE_7.md).
- [Validación técnica fase 6](https://github.com/Badfriend20/backlog_quest/actions/runs/48133813591): 193/193 pruebas (45 archivos), compilación, arquitectura, texto, ESLint y Prettier correctos, sin formateo automático.
- [Regresión y aceptación Chromium fase 6](https://github.com/Badfriend20/backlog_quest/actions/runs/48133813490): seis perfiles, regresión general y fases 4–6 aprobadas.
- [Validación técnica fase 5](https://github.com/Badfriend20/backlog_quest/actions/runs/48129189952), [regresión Chromium fase 5](https://github.com/Badfriend20/backlog_quest/actions/runs/48129190174).
- [Validación técnica fase 4](https://github.com/Badfriend20/backlog_quest/actions/runs/48122225490), [regresión Chromium fase 4](https://github.com/Badfriend20/backlog_quest/actions/runs/48122225515).
- [Validación fase 1](https://github.com/Badfriend20/backlog_quest/actions/runs/48097921575), [regresión fases 2–3](https://github.com/Badfriend20/backlog_quest/actions/runs/48101426317).
- Reanudar desde el HEAD real de la rama y comprobar CI antes de escribir; no asumir que este SHA sigue siendo HEAD.
- No fusionar ni publicar sin autorización. Mantener las tareas pendientes de fases 7 y 8 y la auditoría local final de respaldos privados.

## Fase 0 — Preparación (cerrada)

- [x] Rama de renovación separada y PR borrador; producción intacta.
- [x] Documentación de contratos, términos y migración; ejemplos públicos sintéticos.
- [x] CI de compilación, Vitest, arquitectura, codificación, ESLint y Prettier.
- [x] CI de navegador Chromium con capturas y prueba offline.

## Fase 1 — Modelo e integridad (cerrada en alcance validado)

- [x] Relación canal–recurso de muchos a muchos; editar desde ambos extremos.
- [x] Diferenciar compatibilidad ausente (sin restricción) y lista vacía (ningún recurso).
- [x] Filtrado de modalidades y recursos en selección; validación de activación.
- [x] Matriz de compatibilidad, manejo de canales fusionados/desactivados y referencias históricas.
- [x] Vista previa de importación, diagnóstico de referencias y rechazo de IDs duplicados.
- [x] Protección frente a escritura de pestaña obsoleta; respaldo anterior y recuperación explícita.
- [x] Deshacer varias operaciones, recuperación de demostración, manejo de errores de almacenamiento.
- [x] Importación selectiva y fusión explícita de notas, etiquetas, objetivos, campos y sesiones.
- [x] Adición segura de contenidos, modalidades y recorridos cerrados a registros existentes, sin reasignar misiones.
- [x] Auditoría real local del migrador con los dos respaldos privados: identificadores, orden, historial, idempotencia y cero errores de integridad; seis advertencias históricas conservadas.
- [x] Evidencia: `20f0374`, `docs/V3_FASE_1.md`, 147 pruebas.
- [ ] Regresión final: repetir auditoría con el migrador definitivo, revisar almacenamiento lleno y cambios concurrentes; no subir el respaldo. Esta tarea se cierra en fase 7.

## Fase 2 — Sistema de diseño (cerrada en alcance validado)

- [x] Tokens de color, superficies, radios, espaciado y transiciones.
- [x] Botones, iconos SVG, chips, controles de prioridad, interruptores y segmentación reutilizables.
- [x] Filtros responsivos, panel inferior móvil, modales y menús con teclado.
- [x] Cuatro temas refinados y pruebas de contraste de texto y estados.
- [x] Tamaños táctiles y movimiento reducido.
- [x] Capturas Chromium de vistas principales, temas y panel móvil.
- [ ] Regresión visual final tras las funcionalidades nuevas: unificar controles restantes, comprobar estados vacío/error/carga real, contraste, foco, iconografía, tooltips y ausencia de desbordamiento. Se cierra en fase 7.

## Fase 3 — Navegación (cerrada en alcance validado)

- [x] Barra inferior Inicio, Lista, Colección, Plan y Más.
- [x] Barra lateral plegable en escritorio y vista compacta tablet.
- [x] Búsqueda global bajo demanda (Ctrl/Cmd+K), atajo de creación y acciones rápidas.
- [x] Filtros y layout conservados por pestaña y espacio.
- [x] Historial de vistas y detalle, restauración de scroll y retorno del editor.
- [x] Protección de borradores al cerrar editor y menú Más con historial.
- [x] Regresión técnica y Chromium: 152 pruebas en el corte de fases 2–3.
- [ ] Regresión final con modales anidados, navegación jerárquica en Android/PWA instalada, gestos de atrás, safe areas y etiquetas completas. Se cierra en fase 7.

## Fase 4 — Flujo principal y catálogo (cerrada)

Implementación cerrada en `bc1715c` con CI técnico y navegador satisfactorios. Las tareas se verificaron mediante pruebas unitarias, de integración y aceptación en `scripts/smoke-phase4.mjs`, además de la revisión de interfaz.

- [x] Inicio con resumen, misiones activas, plan diario, recomendaciones, balance y bitácora.
- [x] Colección con lista/cuadrícula, búsqueda y filtros relacionados canal–recurso.
- [x] Detalle de actividad separado del editor, acciones de misión y navegación.
- [x] Personalización de módulos de inicio mediante preferencias.
- [x] Portadas locales opcionales comprimidas (sin enlaces externos).
- [x] Favoritos, archivado reversible y exclusión de archivados de rotación.
- [x] Duplicación de actividad sin copiar historial ni identificadores de modalidades.
- [x] Edición múltiple de favoritos, archivo, prioridad y etiquetas.
- [x] Creación rápida y modo avanzado.
- [x] Prevención de dependencias circulares al editar/crear.
- [x] Plantillas de actividades y de planificación de misiones.
- [x] Refactorizar LibraryView a menos de 350 líneas; extraer composición y lógica sin romper filtros.
- [x] Guardar formato definitivo y quitar el paso temporal Format for review de CI.
- [x] Verificar que favoritos, portadas, archivo, plantillas y módulos sobreviven guardar, recargar, exportar e importar.
- [x] Verificar que una misión activa no se archiva, que una archivada no se activa ni recomienda y que restaurar conserva orden, relaciones e historial.
- [x] Verificar duplicación con contenidos, modalidades, notas y campos; garantizar IDs nuevos y cero recorridos/misiones heredados.
- [x] Verificar edición masiva con selección visible, cambios de filtro, privacidad y deshacer.
- [x] Verificar creación rápida, avanzada, contenido inicial, aplicación/eliminación de plantillas y guardado de borrador; impedir referencias inválidas.
- [x] Validar ciclos transitivos, selección de modalidad y contenido, incompatibilidad de recurso y conflictos de franjas.
- [x] Revisar UX de editor y detalle: secciones claras, guardado accesible, confirmación de cambios sin guardar, acciones contextualizadas y estado vacío.
- [x] Revisar listas grandes, filtros de etiquetas/contenidos y agrupación/paginación si hacen falta; conservar el rendimiento.
- [x] Revisar duplicación/reordenamiento de contenidos y modalidades, historial y advertencias al desvincular relaciones; evitar cambios destructivos implícitos.
- [x] Verificar pausa, aplazamiento, abandono, finalización, nuevo recorrido y registro real de sesiones.
- [x] CI verde sin modificaciones automáticas, pruebas de navegador de estos flujos, actualizar documentación y marcar fase cerrada.

**Decisiones y alcance de comprobación:** portadas locales comprimidas, paginación de 60 actividades (prueba sintética de 150 registros), filtros de etiquetas/contenidos, selección múltiple acotada a resultados visibles y protección de borradores. La duplicación conserva configuración y campos, pero reinicia progreso, sesiones e historial con identificadores nuevos. Las plantillas se aplican al crear, no sobrescriben actividades existentes. La prueba de 1000 actividades, la auditoría global de accesibilidad/privacidad y Android físico permanecen en fase 7.

## Fase 5 — Rotación, recursos y planificación (cerrada)

Implementación validada en `428e295`. Evidencia y límites en [V3_FASE_5.md](V3_FASE_5.md).

- [x] Orden manual separado de recomendación dinámica, posiciones fijadas y movimiento por flechas/posición.
- [x] Arrastre HTML y táctil desde manejador entre posiciones visibles.
- [x] Filtros básicos de estado y búsqueda; matriz canal–recurso editable.
- [x] Agenda semanal y calendario mensual navegable más allá del horizonte.
- [x] Filtros avanzados de lista: prioridad, canal, recurso, etiquetas, estado, dependencias y fecha; conservar preferencias y limpiar de manera intuitiva.
- [x] Mostrar filtros también en sugerencias cuando corresponda, sin mutar orden manual ni perder posiciones fijas.
- [x] Pesos configurables del algoritmo: prioridad, orden manual, deuda de rotación, prioridad de recurso, penalización por recurso activo y diversidad. Mantener valores actuales como default, validar límites y ofrecer restablecer.
- [x] Desglose de puntuación por factor y explicación comprensible; suma consistente con ranking.
- [x] Simulación con fecha/pesos/filtros temporales sin guardar ni reordenar la lista; comparar ranking actual y simulado.
- [x] Acciones de organización por grupos/selección cuando sean compatibles con posiciones fijas y dependencias.
- [x] Mejorar recursos/canales: estado activo, iconos o color, conteos, último uso y acceso a actividades filtradas.
- [x] Excepciones individuales de calendario: omitir/agregar/cambiar sesión puntual, sin alterar regla recurrente; detectar conflictos de día/franja.
- [x] Navegación de fechas, hoy, agenda/semana/mes, sesiones con rango de duración y edición directa de excepciones.
- [x] Carga diaria/semanal estimada a partir de duración mínima/máxima, distinguir del tiempo real registrado.
- [x] Exportar calendario (ICS) con fechas/franjas y duración cuando proceda; respetar zona horaria y no inventar horas exactas para franjas sin horario.
- [x] Pruebas de reglas, pesos, orden, diversidad, fechas, excepciones, conflictos, exportación y regresión táctil/teclado. CI verde y documentación.

**Decisiones y alcance de comprobación:** multiplicadores 0–3 (default 1), simulación con historial real disponible, grupos con protección de posiciones y dependencias, excepciones de día/franja compatibles con reglas anteriores, ICS de día completo sin inventar horarios. Arrastre táctil comprobado con eventos CDP en Chromium móvil emulado, entre manejadores visibles; Android físico y revisión integral permanecen en fase 7.

## Fase 6 — Personalización e historial (cerrada)

Implementación validada en `d3828e1`. Ver [V3_FASE_6.md](V3_FASE_6.md).

- [x] Historial en tarjetas móviles/tabla escritorio, búsqueda, estado y recurso.
- [x] Estadísticas y gráficas de doce meses de recorridos cerrados y minutos reales registrados.
- [x] Configuración por categorías, paletas editables y copiar tema predefinido.
- [x] Colecciones inteligentes mediante filtros guardados, nombrar/editar/eliminar y volver a aplicar sin duplicar actividades.
- [x] Filtros de historial por actividad, fecha inicial/final, resultado, canal y recurso; agrupación mes/año y acceso a detalle/recorrido.
- [x] Estadísticas por periodos elegibles, terminaciones/repeticiones y comparativa de recursos; diferenciar tiempo real de planificación.
- [x] Exportar historial CSV de los filtros activos, escapado correcto, UTF-8 y privacidad.
- [x] Buscador de configuración que localice opciones y navegue a su categoría.
- [x] Tema automático siguiendo preferencia del sistema, sin romper custom ni los cuatro presets.
- [x] Guardar, aplicar, renombrar, duplicar y eliminar varios temas personalizados.
- [x] Importar/exportar temas con validación de formato, colores y contraste; no sobrescribir sin decisión explícita.
- [x] Revisar densidad de tarjetas, tamaños y movimiento reducido; conservar elección en JSON.
- [x] Auditoría de los seis perfiles de vocabulario (gaming, genérico, lectura, aprendizaje, proyectos y personalizado); títulos, formularios, estados, mensajes, placeholders, singular/plural y creación rápida, sin modificar identificadores.
- [x] Pruebas de persistencia, compatibilidad de JSON antiguo, filtros, estadísticas, CSV, temas y ejemplos genéricos. CI verde y documentación.

Las estadísticas de tiempo real se calculan a nivel de actividad; no se atribuyen sesiones a un recurso o recorrido sin datos de relación. Las paletas con contraste insuficiente requieren confirmación expresa. La revisión global de accesibilidad y las pruebas físicas siguen en fase 7.

## Fase 7 — PWA, accesibilidad y validación integral (automatización aprobada; cierre integral pendiente)

- [x] Comprobación manual de actualizaciones de PWA, foco y teclado en modales.
- [x] Pruebas de navegador con seis ejemplos, móvil emulado y recarga offline.
- [ ] Obtener CI completamente verde en la rama definitiva, sin formateo automático previo a comprobaciones. Corte actual aprobado en ambos workflows; repetir tras fase 8.
- [ ] Ejecutar pruebas integrales específicas de fases 4–6 y 8, incluidas operaciones destructivas y deshacer. Fases 4–6 y pruebas específicas de fase 7 aprobadas; falta la regresión con fase 8 completa.
- [ ] Ejecutar auditoría de migración local sobre respaldos originales con código definitivo; verificar round-trip, relaciones e historial. Guardar solo resultados agregados. Ambos respaldos auditados localmente en el corte actual, cero errores y seis advertencias heredadas; repetir con el código definitivo.
- [x] Validar con colección grande sintética (p. ej., 1000 actividades, múltiples modalidades/recorridos) y documentar tiempos, problemas y mejoras reales.
- [x] Revisar capturas reales de todas las vistas y flujos principales a varios anchos móvil, tablet y escritorio, cuatro temas y genérico.
- [ ] Revisar accesibilidad con herramientas automatizadas y teclado: nombres accesibles, foco, modales anidados, tabs, contraste, targets, zoom, movimiento reducido, scroll y safe areas. 29 escaneos axe sin infracciones detectadas; teclado, foco, tabs y reflujo de las vistas examinadas aprobados. Pendientes revisión exhaustiva de targets, zoom y TalkBack en dispositivo.
- [x] Verificar privacidad de actividades privadas en búsqueda, colección, lista, inicio, sugerencias, historial y exportaciones conforme a preferencias y contratos.
- [ ] Verificar actualización de service worker, protección de borradores, persistencia, offline después de primera carga, instalación y recuperación de errores de almacenamiento. Actualización efectiva de service worker, borradores, recarga offline, persistencia, manifest/iconos y protección ante almacenamiento corrupto aprobados en Chromium; instalación física y escenarios manuales de cuota/denegación pendientes.
- [ ] Probar Android físico/PWA instalada: Back, menú, modales, teclado, arrastre, rotación de pantalla, instalación y actualización. No declarar comprobado con emulación solamente; si no hay dispositivo disponible, dejar caso manual explícito con instrucciones para reproducir y separar del cierre automatizado.
- [x] Documentar evidencias, limitaciones y pasos para prueba manual. No presentar pruebas ausentes como satisfactorias.

**Evidencia:** [informe de fase 7](V3_FASE_7.md), [CI técnico](https://github.com/Badfriend20/backlog_quest/actions/runs/48150060572), [CI navegador](https://github.com/Badfriend20/backlog_quest/actions/runs/48150060541). El guion Android queda explícitamente pendiente; ninguna prueba ausente se considera aprobada.

## Fase 8 — Expansiones funcionales

- [x] Objetivos por actividad, campos de texto y sesiones reales manuales.
- [x] Temporizador con pausa/reanudación y edición de sesiones; limitado a sesión de navegador, no servicio de fondo.
- [x] Espacios independientes, renombrado y exportación/importación conjunta sin sobrescribir.
- [x] Importación selectiva de nuevas actividades y fusión por campo.
- [x] Campos personalizados tipados: texto, número, fecha, booleano y selección; editar/validar, conservar campos anteriores como texto y exportar/importar.
- [x] Unidades de progreso configurables por actividad (páginas, capítulos, módulos, porcentaje, etc.), valor actual/objetivo opcionales; no inventar progreso a partir del historial.
- [x] Objetivos mensuales/anuales con periodo, métrica y objetivo; progreso calculado desde registros reales y resultados conservados.
- [x] Administración avanzada de espacios: duplicar/vaciar/archivar/restaurar/eliminar con confirmación, impedir pérdida accidental del principal, conservar separación y selección activa.
- [x] Exportaciones individuales de actividades, catálogos y configuraciones con formatos identificados, vista previa, compatibilidad y tratamiento de dependencias; no incluir datos ajenos innecesariamente.
- [x] Verificar recuperación/exportación de todos los espacios, almacenamiento lleno simulado y migración de datos anteriores. La cuota real en Android queda en aceptación manual.
- [x] Cierre de CI de fase 8: 209/209 pruebas, compilación, arquitectura, texto, ESLint, Prettier y aceptación Chromium aprobados.

**Evidencia fase 8:** [validación técnica de implementación](https://github.com/Badfriend20/backlog_quest/actions/runs/48189890421), 207/207 pruebas, compilación, arquitectura, texto, lint y Prettier. El corte posterior incorpora recuperación de espacios guardados, pruebas de cuota y aceptación Chromium específica (`scripts/smoke-phase8.mjs`); verificar las últimas ejecuciones antes de cerrar. [Informe de fase 8](V3_FASE_8.md).

## Fase 9 — Cierre de versión

- [x] Actualizar documentación funcional, arquitectura, migración, offline, pruebas y changelog conforme al código final.
- [x] Actualizar versión a 3.0.0 de forma consistente (package, lockfile, interfaz, PWA y archivo público de versión).
- [x] Mantener PR actualizado con alcance, evidencia, límites y pruebas manuales pendientes.
- [x] Revisar inventario completo del diff y archivos de datos: sin respaldos privados; JSON inicial vacío.
- [x] Autorización del usuario para terminar fase 9, incluido el merge y despliegue según el alcance acordado.
- [ ] Tras aprobación, seguir proceso de publicación, comprobar versión y funcionamiento en GitHub Pages.
- [ ] Ejecutar el guion manual en Android físico/PWA instalada tras la publicación; registrar resultados y corregir incidencias antes de declarar validada la versión.

**Evidencia de cierre fase 8:** [CI técnico](https://github.com/Badfriend20/backlog_quest/actions/runs/48197815273) y [regresión Chromium](https://github.com/Badfriend20/backlog_quest/actions/runs/48197815277) aprobados, 209/209 pruebas. **Fase 9:** [validación de versión](https://github.com/Badfriend20/backlog_quest/actions/runs/48198391328) aprobó compilación, Pages, 209 pruebas, arquitectura, texto y lint; se aplicó la corrección de dos líneas de formato. Confirmar CI del último commit antes de publicar.

## Registro de evidencia y continuidad

| Fecha      | Fase | Evidencia                                  | Resultado                                                                               |
| ---------- | ---- | ------------------------------------------ | --------------------------------------------------------------------------------------- |
| 2026-12-08 | 1    | `20f0374`, CI 48097921575, auditoría local | 147 pruebas; migración sin errores, seis advertencias históricas                        |
| 2026-12-08 | 2–3  | `df01914`, CI 48101426402 y 48101426317    | 152 pruebas, regresión Chromium satisfactoria                                           |
| 2026-12-08 | 4    | `a801b03`, CI 48102570668 y 48102570648    | 156 pruebas y navegador satisfactorios; arquitectura falla por LibraryView > 350 líneas |

Cierre fase 4: `bc1715c`, CI 48122225490 y 48122225515. 163 pruebas y aceptación Chromium correctas; arquitectura y formato sin modificaciones automáticas. La fase 5 fue autorizada posteriormente.

Cierre fase 5: `428e295`, CI 48129189952 y 48129190174. 181 pruebas, aceptación Chromium, teclado, arrastre táctil emulado, persistencia, excepciones e ICS satisfactorios; arquitectura y formato sin modificaciones automáticas. No iniciar fase 6 sin autorización.
