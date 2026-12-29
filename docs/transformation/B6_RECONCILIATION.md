# B6.01 · Reconciliación funcional F01–F68

Alcance: corte técnico del núcleo de 5.0, no certificación física ni despliegue.
El inventario original permanece en CAPABILITY_INVENTORY.md. C/R/F significan
conservar, reconstruir o fusionar según aquel inventario; aquí se documenta
el resultado, no equivalencia visual de todos los botones. La evidencia combina
B3, B4, B5 y la regresión específica B6.01; B6.04 verifica los AC completos.

Los nombres de módulos se refieren a `v5/src/`. Core = application/core.ts;
Commands = application/commands.ts; Catalogs = application/catalogs.ts;
Planning = application/planning.ts + domain/planning.ts. UI usa la misma
ruta canónica y comandos transaccionales. Las excepciones aprobadas Q07 son
**solo** las extensiones detalladas al final; no son pérdida de datos.

| F   | Resultado de núcleo / disposición                                                                                                                             | Evidencia implementada                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| F01 | Inicio con continuidad, hoy, sugerencias, equilibrio y registro reciente                                                                                      | ui/home-page, domain/planning, B5                                |
| F02 | Módulos pertinentes habilitables y cantidad de sugerencias, sin editor de dashboard duplicado                                                                 | ui/core-settings, ui/agenda-page, home-page                      |
| F03 | Navegación inferior y lateral, topbar, selector de espacios                                                                                                   | ui/app, styles, B2–B3                                            |
| F04 | Buscar y alta global sobre biblioteca y editor existente, Ctrl/⌘+K y Alt+N                                                                                    | ui/app, v5-b6-browser                                            |
| F05 | Back de ruta y diálogo, nivel detalle, filtros/orden/página recordados por espacio durante la sesión; recarga limpia deliberada                               | ui/app, primitives, view-state, library, queue-page, run-library |
| F06 | Alta mínima, detalle, edición única sin agregar a Lista automáticamente                                                                                       | Commands, Core, ui/editors, activity-detail, B4                  |
| F07 | Título, tipo, notas, etiquetas, prioridad, portada URL o raster local (1 MiB, incluida en backup)                                                             | ui/detail-editors, cover-field, platform/files                   |
| F08 | Lista/cuadrícula, orden y paginado sin reordenar Lista                                                                                                        | ui/library, domain/library, B4                                   |
| F09 | Filtros combinables estado, prioridad, etiqueta, parte, recurso, plataforma, favorito, archivo, privacidad, contexto registrado/previsto                      | domain/library, ui/library, B4                                   |
| F10 | Prioridad actividad compartida en tarjetas y planificación, feedback y recuperación                                                                           | Core, ui/activity-card, queue-page, run-library, app             |
| F11 | Favorito, archive/restore y privado independientes; no borran hechos                                                                                          | Core, ui/library, activity-detail, B4                            |
| F12 | Duplicado con preview de alcance e IDs nuevos; edición/archivo de selección, sin historia                                                                     | Core, ui/library, activity-detail, core.test                     |
| F13 | Disponibilidad futura y dependencias sin ciclos, ranking respeta elegibilidad                                                                                 | Core, domain/validate, compatibility, planning                   |
| F14 | Partes opcionales, editar, ordenar, retirar/borrar con protección de historia agregada y ejecuciones abiertas                                                 | Core, detail-editors, activity-detail, core.test                 |
| F15 | Crear/editar/quitar plantilla de actividad/acceso, usar en alta y contexto; impedir borrado de preset vinculado                                               | Core, ui/preset-settings, editors, activity-detail, core.test    |
| F16 | Guardar, aplicar y eliminar vistas de filtros nombradas sin otra colección ni copia de registros                                                              | Core, ui/library, core.test                                      |
| F17 | Checklist editable, campos tipados por capacidad, progreso separado                                                                                           | Core, ui/activity-detail, detail-editors, core.test              |
| F18 | Medidas manuales con unidad/meta y notas, ejecución/agregado diferenciados                                                                                    | Core, ui/detail-editors, run-editors, B4                         |
| F19 | Borrado confirmado con impacto de sesiones, recorridos, dependencias, Lista y eventos; recuperación                                                           | Core, ui/activity-detail, app                                    |
| F20 | Plataformas con imagen local/URL, renombre y fusión explícita por ID                                                                                          | Catalogs, ui/catalog-page, cover-field, B4                       |
| F21 | Método, origen/estado y etiqueta visible/oculta configurables; etiquetas históricas congeladas                                                                | domain/compatibility, ui/core-shared, catalog-page               |
| F22 | Recurso físico con prioridad, portada, notes, retirada, entornos; sin duplicar por OS                                                                         | Catalogs, ui/catalog-page, cover-field, B4–B5                    |
| F23 | Reglas de plataforma/acceso y entorno/recurso; permitir, bloquear, desconocido explicable                                                                     | domain/compatibility, ui/catalog-page, detail-editors, B4        |
| F24 | Acceso por licencia/edición, disponibilidad/política/notes; preferencia de contexto futuro, dato legacy sin equivalente en auditoría Q11                      | Core, ui/detail-editors, domain/compatibility, CONVERSION_MAP    |
| F25 | Elegir/crear acceso, plataforma, método, recurso y entorno dentro de edición o borrador de ejecución; todo o nada                                             | Core, ui/run-relations, run-editors, detail-editors, core.test   |
| F26 | Conteos por tipo de referencia, preview de impacto con títulos privados ocultos por defecto                                                                   | Catalogs, ui/catalog-page, core.test                             |
| F27 | Fusión explícita, reasignación futura, retirada/borrado bloqueado por uso; snapshot pasado preservado                                                         | Catalogs, ui/catalog-page, B4                                    |
| F28 | Disponibilidad y estados semánticos; prioridad independiente de actividad y equipo                                                                            | domain/compatibility, planning, ui/catalog-page, detail-editors  |
| F29 | Editor único de catálogos, método/alias/etiquetas en contexto; informe conserva preferencias legacy sin equivalente ejecutable                                | Catalogs, ui/catalog-page, CONVERSION_MAP                        |
| F30 | Empezar, continuar, planificar, registrar pasado y alcance opcional                                                                                           | Core, ui/run-editors, activity-detail, B4                        |
| F31 | Cambio real de contexto con continuidad confirmada, corrección sin nuevo uso; corrección explícita del ámbito, contenido realmente distinto es otra ejecución | Core, ui/run-editors, core.test                                  |
| F32 | Pausa, aplazar futuro, mover, cerrar/abandonar/creditar; no confundir Lista y ejecución                                                                       | Core, Planning, ui/activity-detail, queue-page, B5               |
| F33 | Edición nombre, inicio conocido, ámbito, resultado, contexto, progreso y notas; eliminar hecho explícitamente y desacoplar sesiones; recuperar revisión       | Core, ui/run-editors, activity-detail, app, core.test            |
| F34 | Historial global por fecha/resultado/plataforma/recurso histórico, texto, agrupación y detalle; fecha ausente no inventada                                    | domain/history, ui/run-library, history.test                     |
| F35 | Créditos de actividad y parte (incluidos agregados sin ejecución), repeticiones, progreso, bitácora reciente                                                  | domain/compatibility, history, ui/home-page, run-library         |
| F36 | Sesión real manual con minutos opcionales, notas, fecha y contexto, corrección; temporizador diferido                                                         | Core, ui/run-editors, activity-detail, B4                        |
| F37 | Resumen filtrado de sesiones/minutos y recurso físico por ID, distinguir desconocido/estimado; gráficas y CSV diferidos                                       | domain/history, ui/run-library, history.test                     |
| F38 | Metas de periodo sobre hechos, métricas y objetivos configurables                                                                                             | domain/agenda, ui/agenda-page, home-page, B5                     |
| F39 | Eventos de comandos vinculados a actividad/ejecución, motivos de elegibilidad y reparación contextual                                                         | Core, ui/home-page, activity-detail, catalog-page                |
| F40 | Lista manual/sugerida, filtros, estado/intención futura                                                                                                       | Planning, ui/queue-page, B5                                      |
| F41 | Posición absoluta/fija, subir/bajar, arrastre mouse/táctil, teclado; no altera asignación/prioridad                                                           | Planning, ui/queue-page, v5-b6-browser                           |
| F42 | Selección por filtros y todas las páginas, preview de afectados/excluidos en lote                                                                             | Planning, ui/queue-page, B5                                      |
| F43 | Asignación fija/preferida/automática y lote con reglas; no reescribe hechos                                                                                   | Planning, ui/queue-page, B5                                      |
| F44 | Ranking puro, elegibilidad, deuda física, prioridad, diversidad, penalización y explicación                                                                   | domain/planning, B5                                              |
| F45 | Prioridad inline, iniciar con contexto, mover mitad/tercios/final sin iniciar                                                                                 | ui/queue-page, home-page, Planning, v5-b6-browser                |
| F46 | Pesos ajustables y explicación, conservados en respaldo; simulador diferido                                                                                   | ui/agenda-page, domain/planning, B5                              |
| F47 | Agenda opcional, perfiles/franjas, recurrencias y estimación de rango de minutos                                                                              | ui/agenda-page, domain/agenda, B5                                |
| F48 | Conflictos con confirmación, excepciones, navegación hoy/semanas e inicio ISO 1/7                                                                             | domain/agenda, ui/agenda-page, v5-b6-browser                     |
| F49 | Carga estimada diaria/semanal separando sin estimación; ICS diferido                                                                                          | domain/agenda, ui/agenda-page, history.test                      |
| F50 | Plantillas agenda aplicar/guardar/actualizar/renombrar/quitar, cantidad, aplazamiento y notas de ayuda no ejecutables                                         | ui/agenda-page, preset-settings, Planning, v5-b6-browser         |
| F51 | Espacio independiente, perfil/capacidades, renombre/selección                                                                                                 | Commands, ui/app, editors, B3                                    |
| F52 | Preview modos catálogos, configuración, biblioteca/Lista sin historia o completo; nuevas IDs, original intacto; alta con ajustes de otro espacio              | Commands, ui/editors, app, commands.test                         |
| F53 | Archivar/restaurar, vaciar activo con respaldo y nombre, eliminar archivado no activo                                                                         | Commands, ui/app, v5-b6-browser                                  |
| F54 | Vocabulario por perfil y ajustes personalizados con fallback, no cambia dominio                                                                               | ui/labels, core-settings, B3                                     |
| F55 | Tema claro/oscuro/sistema, paleta, densidad, texto, movimiento, superficies y tokens                                                                          | ui/app, styles, B3                                               |
| F56 | Paleta editable y contraste, preferencia completa respaldada; CRUD/import/export avanzado de temas diferido                                                   | ui/app, platform/files, B3                                       |
| F57 | Tooltips efectivos, etiquetas de método, privacidad por defecto; confirmaciones estructurales no desactivables                                                | ui/core-settings, app, core-shared, catalog-page                 |
| F58 | Índice/búsqueda sensible a capacidades, foco en sección, sin editores duplicados                                                                              | ui/settings-index, v5-b6-browser                                 |
| F59 | Seis perfiles de ejemplo en espacios de práctica independientes; no sustituyen trabajo                                                                        | ui/app, contract/examples, Commands                              |
| F60 | JSON canónico completo espacio/paquete, preview, validación, atomicidad, round-trip, recuperación                                                             | platform/files, application/workspace, Commands, B3, B6.02–03    |
| F61 | Respaldo íntegro y reutilización local por modos F52; portabilidad parcial entre backups diferida                                                             | Commands, ui/app, editors, B6.02–03                              |
| F62 | Estado almacenamiento, error accionable, recuperación de última revisión y detección de corrupción                                                            | persistence/indexed-db, ui/app, B3                               |
| F63 | Vaciado con respaldo, demo independiente, restauración de revisión explícita                                                                                  | Commands, ui/app, v5-b6-browser                                  |
| F64 | Local-first IndexedDB, PWA instalable/offline aislada y build estático                                                                                        | platform, vite.v5.config.ts, B3; actualización release B6.04–06  |
| F65 | Buscar/aplicar actualización manual preparando datos, versión y bloqueo por borrador                                                                          | ui/app, platform, B3; entre releases B6.04–06                    |
| F66 | Feedback y recuperación por revisión, confirmación de alcance completo, foco/Back, teclado/táctil, privacidad; validación transversal B6.04                   | ui/app, primitives, activity-detail, v5-b6-browser, B2–B5        |
| F67 | Fuera por D02/D24: no lectores legacy ni modelo espejo; conversor puntual externo                                                                             | scripts/v5-convert.mjs, v5-conversion.mjs                        |
| F68 | Fuera: no duplicar ajustes ni datos, no demo destructiva, ni hijos automáticos                                                                                | F06/F25/F54/F58/F59, B3–B4                                       |

## Límites explícitos y diferimientos

Q07 confirmado 28-12-2026: F36 temporizador; F37 gráficas/CSV; F46 simulador;
F49 ICS; F56 gestión avanzada de temas; F61 portabilidad parcial. Revalorar
después de 5.0 según uso, con dependencias/preview para importación parcial.
No se eliminan preferencias ni hechos. La conversión guarda en su auditoría
privada los datos sin equivalente ejecutable (no se inventa historial ni se
admite compatibilidad automática). No se modificó el backup canónico ya creado.

Decisiones técnicas de este cierre: imágenes locales raster <=1 MiB; historial
filtra etiquetas históricas de contexto (incluidos segmentos previos), agrupa uso
real por ID físico cuando existe, no por nombres coincidentes; corrección del
ámbito modifica solo el título de la parte y crédito explícito de la misma
ejecución, sin inventar otro segmento. F05 recuerda vista durante la sesión del
navegador y no escribe preferencias de navegación en el JSON. Deshacer recupera
la revisión completa previa, no una transacción arbitraria. Los perfiles
desactivados no borran sus datos. B6.04 valida reflujo, accesibilidad, rendimiento,
regresiones y alcance de flujos con evidencia integral; B6.05 prepara rollback y
estrategia de aceptación. No hay publicación ni aceptación física todavía.

## Evidencia de cierre técnico

- `npm run validate:v5`: 118 tests del runtime (7 archivos), 5 de conversión,
  lint sin avisos, tipos canónicos y arquitectura (42 módulos, sin ciclos),
  build/PWA correctos. `scripts/v5-b6-browser.mjs` aprobado en 384×854 y
  1280×854 sobre fixture sintético, con arrastre real, teclado, exportación
  y vaciado protegido, reload.
- `scripts/v5-b6-reconciliation-browser.mjs`: aprobado en 384×854 y 1280×854.
  Navegación Back y filtro retenido, imagen local, cancelación de borrador
  sin huérfanos, creación de contexto junto al registro pasado, filtros por
  fechas/plataforma/recurso histórico, créditos de parte, corrección de
  ejecución y CRUD de plantilla (alta/edición); exportación comprueba los
  hechos, relaciones, imagen y ajustes. Cero errores de página. Fixture
  sintético; no se usa ni escribe el backup real. Ambas regresiones quedan en CI.
- JS inicial 490,32 kB (142,07 kB gzip), precache 572,32 KiB; lazy-load de
  detalle, catálogos, plantillas y seis ejemplos, pero excede presupuesto
  provisional raw/shell. Optimización y validación integral en B6.04.
  Gate remoto completo [52474626956](https://github.com/Badfriend20/backlog_quest/actions/runs/52474626956)
  aprobado sobre `37d0eb941207ee303de7d31efa718f561164834d`: validación,
  prototipo, navegador B2–B5 y ambas regresiones B6.01. No equivale a B6.04.

Evidencia integral posterior: [B6_GATE.md](B6_GATE.md). Los tamaños anteriores son mediciones históricas del checkpoint B6.01.
