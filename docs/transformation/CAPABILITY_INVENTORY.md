# Bloque 0 · Inventario funcional y decisión por capacidad

Referencia: código y documentación de 4.0.6. **C** conservar capacidad, **R** rediseñar,
**F** fusionar en una capacidad coherente, **X** retirar la implementación o comportamiento.
**Corte** necesario para el reemplazo funcional; **Ext.** revisar uso/alcance antes del corte
(no equivale a prometerlo ni a borrarlo); **Fuera** no reconstruir tal cual. Bn identifica dónde
se implementa/decide; el modelo y diseño de _todas_ las capacidades de corte se preparan
previamente en B1 y B2. La evidencia es lectura de fuente y documentación, no prueba
de aceptación de 5.0. Los IDs son permanentes para rastrear cambios en PROGRESS.

## Inicio y navegación

| ID  | Capacidad 4.0.6                                                               | Decisión para 5.0                                                                                                | Alcance | Bloque |
| --- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| F01 | Home: métricas, misiones, hoy, recomendaciones, balance de recursos, bitácora | R: inicio orientado a continuar, decidir y agregar; métricas/avisos pertinentes; no otra lista duplicada         | Corte   | B4–5   |
| F02 | Personalizar módulos y cantidad de próximas                                   | R: módulos opcionales por perfil, no bloques vacíos ni configuración indispensable                               | Ext.    | B2/5   |
| F03 | Nav móvil inferior/Más, sidebar desktop, topbar/selector de espacio           | C: lenguaje visual y acceso reconocible; navegación por intención y jerarquía                                    | Corte   | B2–3   |
| F04 | Búsqueda global, acciones rápidas, atajos Ctrl+K y Alt+N                      | F: una búsqueda y un alta; atajos accesibles sin rutas paralelas                                                 | Corte   | B2–4   |
| F05 | Back, rutas de detalle, restaurar vista y filtros                             | R: historial de navegación coherente; cancelar modal sin mutar datos, recordar preferencias locales no entidades | Corte   | B2–3   |

Evidencia: `src/features/dashboard/ui/DashboardView.tsx`, DashboardModulePicker,
PeriodGoalsSummary; `src/features/backlog/ui/AppToolbar.tsx`, AppTopbar, AppNavigation,
GlobalSearch, useAppRoute; `docs/FUNCTIONAL_SPEC.md`, V3_CHECKLIST.

## Biblioteca y actividad

| ID  | Capacidad 4.0.6                                                                                                | Decisión para 5.0                                                                                                  | Alcance | Bloque |
| --- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------- | ------ |
| F06 | Alta mínima, edición general, panel detalle                                                                    | R: capturar por nombre; detalle canónico, alta contextual y guardado único; no agregar a Lista por obligación      | Corte   | B4     |
| F07 | Título, tipo, notas, etiquetas, portada URL/local, prioridad                                                   | C: conservar datos y edición contextual; cover no impide alta                                                      | Corte   | B4     |
| F08 | Biblioteca grid/lista, orden pendientes/alfabético/prioridad/reciente, paginado                                | C: mismas funciones y controles en ambas presentaciones, no alterar Lista                                          | Corte   | B4     |
| F09 | Buscar/filtrar por estado, prioridad, plataforma, recurso, favorito, contenido, etiqueta, archivo y privacidad | F: primitivas de búsqueda/filtros compartidas, diferenciar disponibles/preferidos/usados                           | Corte   | B4–5   |
| F10 | Prioridad editable inline en biblioteca, misiones, sugerencias y Lista                                         | C: un único campo y control; cambio con feedback y Deshacer                                                        | Corte   | B4–5   |
| F11 | Favoritos, archivar/restaurar, privado/ocultar                                                                 | C: opciones independientes, no destruyen registros ni mezclan disponibilidad                                       | Corte   | B4     |
| F12 | Duplicar actividad (nuevos IDs sin historial), editar o archivar selección                                     | R: vista previa de campos y relaciones copiados, misma operación individual/en lote                                | Corte   | B4     |
| F13 | Fecha de disponibilidad futura, dependencias entre actividades                                                 | C: límites claros para recomendaciones; ciclos prohibidos, no alterar el historial                                 | Corte   | B4–5   |
| F14 | Contenidos: alta, tipo, edición, orden, eliminar/retirar                                                       | R: partes reales y opcionales, ámbito completo válido, orden solo si tiene sentido; historia con snapshot          | Corte   | B4     |
| F15 | Plantillas de actividad y agregado rápido de copias por preset                                                 | F: plantillas de captura y acceso como valores reutilizables de un solo flujo; no duplicar accesos por usar preset | Ext.    | B2/4   |
| F16 | Colecciones inteligentes por filtros guardados                                                                 | C: vista guardada, no otra colección de actividades; un motor de filtros                                           | Ext.    | B4     |
| F17 | Objetivos/checklists por actividad y campos personalizados tipados                                             | R: capacidades opcionales por espacio; no competir con ejecución ni progreso real                                  | Ext.    | B1/4   |
| F18 | Progreso medido manual, unidades y objetivo                                                                    | R: diferenciar progreso de ejecución vs medida agregada; no inventar porcentaje                                    | Corte   | B4     |
| F19 | Eliminar actividad y sus relaciones / bitácora, operaciones destructivas                                       | R: archivar preferido, previsualizar impacto y eliminar explícitamente; conservar hechos según contrato del B1     | Corte   | B4     |

Evidencia: `src/features/games/ui/` (LibraryView, LibraryResults, LibraryActivityCard,
ActivityDetail, ActivityManagement, BulkActivityActions, GameEditor, GameContentsSection,
ActivityExtras, ActivityMeasuredProgress, TypedActivityFields, ActivityTemplateTools,
QuickCopyModal, CoverField), `src/shared/kernel/activityTools.ts`, smartCollections,
activityExtras, measuredActivity; `docs/QUICK_COPY.md`, ENTITY_IMAGES, CREATION_FLOW.

## Catálogos, relaciones y contexto

| ID  | Capacidad 4.0.6                                                                                 | Decisión para 5.0                                                                                                                                                 | Alcance | Bloque |
| --- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| F20 | Catálogo de canales/plataformas, portada, estado activo, alta/renombre/fusión por nombre        | R: identidad estable, permitir fusión explícita y preview; no inferir misma entidad por nombre                                                                    | Corte   | B4     |
| F21 | Formas de acceso y reglas de presentación de propiedad                                          | R: origen/posesión por separado, catálogo editable y nombres históricos, no generar reglas de etiqueta para conceptos inexistentes                                | Corte   | B4     |
| F22 | Catálogo de recursos: tipo, nombre, portada, activo, notas, prioridad                           | R: equipo físico/medio independiente de entorno y canal, prioridad inline compartida                                                                              | Corte   | B4–5   |
| F23 | Mapa de compatibilidad canal/recurso y checkbox por editor                                      | R: declarar reglas reutilizables, recursos-entornos, excepciones, desconocido/no compatible; selector explicable                                                  | Corte   | B4     |
| F24 | Copias/modalidades: canal, acceso, recursos, estado, prioridad, sesión ideal, cross-copy, notas | R: un acceso por licencia/edición, no por combinación máquina/OS; evaluar preferencia de acceso vs prioridad duplicada; mantener información antigua al convertir | Corte   | B4     |
| F25 | Crear canales/recursos/accesos inline durante actividad/ejecución y reparar vínculo             | F: selector reusable de elegir/crear/vincular con transacción, estados claros y sin salir del contexto                                                            | Corte   | B4     |
| F26 | Conteos, detalle de relaciones de dispositivos/canales                                          | R: referencias únicas por clase, distinguir futura, histórica y derivada; preview del impacto                                                                     | Corte   | B4     |
| F27 | Eliminar recurso bloqueado por referencias; desactivar en catálogo                              | R: **fusionar identidad**, reasignar futuro, retirar y eliminar seguro desde el propio editor; no obligar a alterar historial                                     | Corte   | B4     |
| F28 | Prioridades, estados, tipos de recurso, disponibilidad / wishlist                               | R: estados semánticos de vida y etiquetas del perfil; prioridad de actividad independiente de prioridad recurso; valores custom no son estados de ejecución       | Corte   | B1/4–5 |
| F29 | Preferencias / etiquetas de acceso antiguas no visibles o duplicadas                            | F: editor de catálogo único, aliases/descripciones/historia cuando útiles; no duplicar gestión en Ajustes y Recursos                                              | Corte   | B4     |

Evidencia: `src/features/devices/domain/deviceCatalog.ts`, catalogUsage; DeviceEditorModal,
DeviceCard, DeviceRelationsModal, CompatibilityMatrix, ChannelCards, PlatformsView;
`src/features/games/ui/CopyAccessFields.tsx`, GameCopyCard, GameCopiesPanel;
`src/features/backlog/application/catalogCommands.ts`, creationCatalog, creationTransaction,
relationLifecycle; `src/shared/kernel/channelCatalog.ts`, questSelectors, quest; settings
OwnershipSettingsSection, PlatformSettingsSection, EditableCatalogSection.

## Ejecuciones, misiones, historial

| ID  | Capacidad 4.0.6                                                                                       | Decisión para 5.0                                                                                                                           | Alcance | Bloque |
| --- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| F30 | Iniciar nueva, continuar, planificar, registrar pasada desde actividad, sugerencia o misión           | R: cuatro intenciones claras sobre una ejecución canónica, selección de ámbito y contexto opcional; nunca falsa partida                     | Corte   | B4     |
| F31 | Cambiar contenido/acceso/recurso, confirmar cross-save o corrección                                   | R: contexto actual explícito y cambio real histórico; corrección no crea uso; mismo acceso no implica mismo progreso                        | Corte   | B4     |
| F32 | Pausar, aplazar, enviar al final, abandonar, terminar/completar                                       | R: separar transiciones de ejecución de intención/orden futuro; distinguir terminar actividad y terminar parte; cierre reversible con aviso | Corte   | B4–5   |
| F33 | Editar recorridos en detalle, gestionar/desacoplar referencias, deshacer/bitácora                     | F: único caso de uso de ejecución, reparación contextual y snapshot pasado; no duplicar misión/partida                                      | Corte   | B4     |
| F34 | Historial global: búsqueda, filtros de fecha/resultado/plataforma/recurso y agrupación, abrir detalle | C: vista derivada de ejecuciones y contexto histórico, fecha desconocida válida                                                             | Corte   | B4     |
| F35 | Terminaciones/repeticiones/progreso y actividad reciente                                              | R: cálculo único de hechos, aceptar agregados históricos explícitos sin fabricar partidas ni fechas                                         | Corte   | B4     |
| F36 | Sesiones reales, minutos/notas, temporizador pausa/reanudación, edición                               | R: registro manual real y atribución verificable opcional; temporizador no servicio de fondo salvo diseño posterior                         | Ext.    | B1/4   |
| F37 | Gráficas y estadísticas temporales, comparación de recursos, CSV de filtros                           | R: distinguir real/estimado, ausente vs cero, privacidad; CSV opcional sin inventar agregados                                               | Ext.    | B4–5   |
| F38 | Objetivos mensuales/anuales (minutos, sesiones, terminaciones)                                        | R: solo hechos registrados con periodo y métrica; capacidades opcionales                                                                    | Ext.    | B5     |
| F39 | Registro histórico de acciones, alertas de relación faltante                                          | F: notificaciones accionables y bitácora de comandos si es útil, no segunda fuente de historial                                             | Corte   | B4     |

Evidencia: `src/features/missions/ui/` (MissionEditor, useExecutionDraft, ExecutionContextFields,
ExecutionHistoryFields, ExecutionAgendaFields, MissionCard, CompletionModal, mission menu);
`src/features/backlog/application/executionCommands.ts`, executionModel, executionProjection,
missionActions; `src/shared/kernel/journeyModel.ts`, periodGoals, activityExtras;
`src/features/history/`, SessionTimer, `docs/CREATION_EXECUTION_FLOW.md`.

## Lista, sugerencias y agenda

| ID  | Capacidad 4.0.6                                                                                                           | Decisión para 5.0                                                                                                                                                   | Alcance | Bloque |
| --- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| F40 | Lista completa, manual/sugerida, filtros y estado de futura actividad                                                     | R: planificación opcional; intención separada de estado/resultado; orden visible frente al de revisión                                                              | Corte   | B5     |
| F41 | Subir/bajar, arrastrar con teclado/táctil, mover a posición exacta, fijar/liberar número                                  | C: preservar todas las acciones, pin explícito y accesible, manipulación no altera prioridad ni asignación                                                          | Corte   | B5     |
| F42 | Organizar selección por nombre/prioridad/posición/recurso, filtros, prioridad y movimiento masivo de todos los resultados | R: mismo control de selección, preview de afectados/excluidos y contexto preservado; no limitado a página                                                           | Corte   | B5     |
| F43 | Asignación de dispositivo y copia desde Lista en modo fijo/automático, también grupos                                     | R: preferir/fijar contexto futuro; límites de compatibilidad y opción de corregir/reducir selección en lote sin tocar partidas                                      | Corte   | B5     |
| F44 | Ranking prioridad, orden, deuda por antigüedad/utilización, recurso, penalización y diversidad                            | R: ranking puro, determinista y explicable; elegibilidad dura, deuda por recurso físico, diversidad si hay alternativa; no codificar pesos anteriores como contrato | Corte   | B5     |
| F45 | Editar prioridad en próximos/sugerida, activar con contexto propuesto, mover a mitad/2 tercios/final sin activar          | C: editar, iniciar, postergar sin trampas; no cambiar orden por ranking automático, opciones compactas                                                              | Corte   | B5     |
| F46 | Configurar pesos, simulador y comparación de resultados                                                                   | R: preferencias comprensibles; simulador solo lectura, detalle avanzado condicionado al uso                                                                         | Ext.    | B5     |
| F47 | Agenda opcional, franjas/perfiles, sesiones semanales y duración estimada                                                 | R: calendario derivado de ejecución planificada/activa, libre si no agenda; franjas semánticas configurables                                                        | Corte   | B5     |
| F48 | Conflictos, reemplazo confirmado, añadir/omitir excepciones, hoy, semanas y semana inicial                                | C: ninguna reprogramación silenciosa, excepciones explícitas, navegación no modifica plan                                                                           | Corte   | B5     |
| F49 | Carga estimada semanal/diaria y exportación ICS                                                                           | R: solo estimado, respetar zona y sin horas inventadas; ICS evaluar valor antes del corte                                                                           | Ext.    | B5     |
| F50 | Plantillas de misión/agenda, posición al aplazar, cantidad de sugerencias y ayuda                                         | F: preferencias de planificación, presets si se usan; no codificar reglas libres textuales como estados                                                             | Ext.    | B2/5   |

Evidencia: `src/features/queue/` (QueueView, QueueModePicker, QueueGroupActions,
QueueDeviceEditor, QueuePositionControl, QueueMoveButton, RotationRecommendationItem,
RotationSimulator, RotationComparison, domain/rotation.ts), `src/features/schedule/ui/`,
`src/shared/kernel/schedule.ts`, calendarOverrides, calendarExport, queueDevices,
queueGroup; settings SlotSettingsSection, QueueSettingsSection, CalendarSettingsSection;
`docs/FUNCTIONAL_SPEC.md`, CREATION_PROGRESS.

## Espacios, configuración, portabilidad y plataforma

| ID  | Capacidad 4.0.6                                                                                                    | Decisión para 5.0                                                                                                                 | Alcance | Bloque |
| --- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| F51 | Espacios independientes: crear vacío, elegir perfil, renombrar/cambiar                                             | R: crear por capacidades, aislamiento por espacio real, nombres flexibles sin catálogo gaming obligatorio                         | Corte   | B3–4   |
| F52 | Reusar selectivamente catálogos/configuración y duplicar espacio                                                   | R: preview, nuevas identidades consistentes, duplicación consciente con historia opcional; no compartir datos por accidente       | Corte   | B3–4   |
| F53 | Archivar/restaurar espacios, vaciar o eliminar con protecciones                                                    | C: confirmar alcance/backup, no destruir principal/activo por error                                                               | Corte   | B3     |
| F54 | Vocabulario perfiles y personalizado, singular/plural, fallback                                                    | R: capacidades y vocabulario por espacio; el nombre visible no gobierna el dominio                                                | Corte   | B1–3   |
| F55 | Temas oscuro/claro/system y paleta, fondo/sidebar/panel, densidad/texto/movimiento                                 | C: identidad visual, tokens únicos, accesibilidad y diseño adaptable; preferencias sin efecto se revisan                          | Corte   | B2–3   |
| F56 | Temas guardados, duplicar, renombrar, importar/exportar temas y contraste                                          | C: diseño reutilizable, portable y seguro; evaluar UI avanzada antes del corte                                                    | Ext.    | B3     |
| F57 | Presentación: tooltips, etiquetas ocultas, confirmaciones, privacidad                                              | R: no confiar en tooltips para errores; confirmaciones estructurales no desactivables por accidente; ajustes efectivos            | Corte   | B2–3   |
| F58 | Índice/buscador de configuración y administración de catálogos                                                     | F: opciones agrupadas por intención y capacidades activas; búsqueda para avanzadas y una única edición de cada dato               | Corte   | B2–3   |
| F59 | Ejemplos seis perfiles y demo reversible con snapshot                                                              | R: ejemplos sintéticos en espacio de práctica independiente; nunca sustituir datos de trabajo para mostrar una demo               | Corte   | B3–4   |
| F60 | Backup JSON completo de espacio y conjunto de espacios, importación/validación                                     | C: formato nuevo identificado, preview, atomicidad y round-trip, resiliencia a corrupción/cuota; sin lector histórico automático  | Corte   | B3/6   |
| F61 | Exportación parcial de actividades/catálogos/configuración, importación selectiva, fusión de campos y dependencias | R: selección consistente de objetos, mapeo de identidad, privacidad y preview; decidir alcance ex ante; no compatibilidad antigua | Ext.    | B3/6   |
| F62 | Recuperación, estado almacenamiento, integridad y diagnóstico                                                      | R: feedback de guardado único, respaldo recuperable, error con acción; nunca sobrescribir válido con corrupto                     | Corte   | B3     |
| F63 | Restablecer datos y restaurar demo                                                                                 | R: operación de espacio aislada, backup previo y decisión explícita; recuperación no rompe otros espacios                         | Corte   | B3     |
| F64 | Persistencia local, PWA instalable, offline, despliegue estático                                                   | C: local-first sin backend, actualización segura, no mezclar builds; elegir storage en B3                                         | Corte   | B3/6   |
| F65 | Buscar actualización, aviso y aplicar nuevo build                                                                  | C: control manual y feedback de versión, proteger borradores                                                                      | Corte   | B3/6   |
| F66 | Deshacer, feedback, teclado/foco/táctil, reflujo y privacidad transversal                                          | R: contrato de comandos, componentes y errores homogéneo; validar en todas las vistas, no por excepciones                         | Corte   | B2–6   |
| F67 | Formatos v1–v5, proyecciones mutables y sincronización misión/partida                                              | X: no portar lectores/adaptadores ni modelo espejo; una conversión fuera del runtime al corte                                     | Fuera   | B1/3/6 |
| F68 | Ajustes duplicados, pantalla genérica llena de controles, demo que reemplaza workspace, crear hijos por defecto    | X: retirar estos mecanismos, mantener sus intenciones vía F06/F25/F54/F58/F59                                                     | Fuera   | B1–4   |

Evidencia: índice completo de 16 entradas en `src/features/settings/domain/settingsSearch.ts`
(temas, vocabulario, acceso, canales, franjas, lista, metas, calendario, presentación,
actualizaciones, ejemplos, portabilidad, espacios, almacenamiento, recuperación y restablecer).
`src/features/settings/ui/`, `src/shared/kernel/workspaceCreation.ts`, workspaces,
workspaceCopy, selectiveImport, partialExport, portableCatalogs, portableSettings,
themePreferences; `src/features/backlog/infrastructure/`, useBacklogCommands, demoSession,
`src/app/composition/PwaUpdatePrompt.tsx`, `vite.config.ts`, `public/version.json`;
`docs/V3_CHECKLIST.md`, DATA_AND_MIGRATION, OFFLINE_AND_CACHE, TESTING.

## Reconciliación y corte

El inventario abarca las siete vistas y el índice completo de ajustes de 4.0.6, más
comportamientos transversales. Los casos de aceptación del B0 especifican resultados,
no congelan cada botón ni el formato de los contratos. Los contratos concretos y
las reglas de estados se cierran en B1; la ubicación y jerarquía visual en B2.

Todo F de extensión debe recibir decisión conservar en corte / posponer con datos
preservados / retirar con equivalencia antes de B6, anotada en DECISIONS/PROGRESS y
acordada cuando afecte uso o información real. No etiquetar como completada la
reconstrucción mientras existan F de corte pendientes sin resolución documentada.

## Resolución de diseño B2 (extensiones)

Q07 se concreta en la tabla de 12 Ext. de [USER_FLOWS.md](USER_FLOWS.md) §5
y D31. La clasificación histórica de B0 se conserva para trazabilidad.
Cada fila tiene destino de UI y bloque; diferimiento no elimina datos ni
implica aceptación del corte. B6 confirma equivalencia, preservación y
diferimientos con Alberto. F61 requiere validador/preview propio antes de
habilitar importación parcial; no añadir retrocompatibilidad.
