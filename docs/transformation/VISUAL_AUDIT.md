# B2.01 · Auditoría de la interfaz 4.0.6

Referencia inspeccionada: HEAD c387844 y código estable 4.0.6 (no abrir datos reales).
La auditoría es de fuentes y de los problemas ya observados por Alberto, no una
afirmación de haber reproducido todas las incidencias. La nueva UI conserva la identidad
oscura violeta/cian, portadas, navegación familiar y densidad útil; no importa la
arquitectura de componentes con estado y controladores anteriores.

| Familia / evidencia en src                                                                          | Disposición                                               | Motivo y requisito B2–B3                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| shared/ui/tokens/GlobalStyles.ts; themeStyle, themePreferences                                      | Adaptar                                                   | Tokens existentes mezclan color literal y alias de panel; conservar paleta/temas, separar superficie, texto, foco, acción y estados; contrastes validados para cada tema                          |
| atoms/Button.tsx / IconButton.tsx                                                                   | Reutilizar concepto y estilo base, adaptar implementación | Radio y altura distintos (10/12 px, compact 38 vs 44); un contrato semántico, mismo target, variantes consistentes, icon-only con nombre accesible                                                |
| atoms/Chip.tsx / PrioritySelectChip.tsx / TooltipChip                                               | Adaptar                                                   | Badge de 24 px no es botón; prioridad editable con target de 44, color ordinal y chevron; texto no truncado; no usar amarillo idéntico para disponibilidad y prioridad                            |
| atoms/SegmentedControl.tsx, Switch.tsx, Disclosure.tsx                                              | Adaptar                                                   | Selección mutuamente excluyente con aria-pressed/radio; toggle solo sí/no persistente; disclosure expresa mostrar/ocultar, no navegación                                                          |
| atoms/Icon.tsx / NavigationIcon                                                                     | Reutilizar iconos propios útiles                          | Tamaño 20, grosor consistente, etiqueta siempre en navegación; iconos decorativos aria-hidden, no emojis ni catálogo de iconos por feature                                                        |
| EntityThumbnail, ActivityCover, CatalogCoverField                                                   | Adaptar                                                   | Un marco por uso, portada 16:9 en biblioteca, thumbnail 64/80 px, placeholder neutro y alt contextual; no cambiar altura al cargar ni exigir portada                                              |
| InlineCreateField, DeviceSelect, DeviceMultiSelect, CopyAccessFields                                | Reemplazar                                                | Alta/reutilización contextual con borrador único; evitar selector vacío sin explicación y duplicación de catálogos. Mostrar reglas heredadas + excepciones                                        |
| layout/Primitives.ts, FilterGrid.ts                                                                 | Adaptar                                                   | Reusar min-width:0, grids/flujos; escala única, no márgenes particulares de cada feature ni overflow de campos largos                                                                             |
| organisms/Modal, useModalFocus, ConfirmationModal, useUnsavedChanges                                | Adaptar comportamiento, reemplazar historial interno      | Dialog/panel de editor único con header/footer, focus trap, restauración, Back coordinado con ruta, borrador y confirmación de impacto                                                            |
| ResponsiveFilters, useDismissiblePopover, GlobalSearch, AppToolbar                                  | Fusionar                                                  | Búsqueda global diferente de filtro local; una acción crear por vista, filtros contextualizados, selección y barra masiva independientes de orden                                                 |
| AppTopbar, AppNavigation, BacklogStyles, NavigationItems                                            | Adaptar                                                   | Mantener nav inferior familiar y sidebar; quitar menú hamburguesa redundante con Más; selector de espacio en cabecera única; versión en Acerca de                                                 |
| LibraryActivityCard / LibraryStyles / LibraryResults                                                | Reemplazar composición                                    | Card actual mezcla apertura, métricas repetidas, estado y botón Gestionar partidas; abrir detalle con superficie, estado una línea, prioridad en zona propia estable; métricas no ceros repetidos |
| GameEditor / GameGeneralPanel / GameCopiesPanel / GamePlaythroughsPanel / ActivityDetail            | Reemplazar                                                | Un detalle por actividad y editor contextual por intención. No meter formulario de relación y recorrido en un único formulario largo; progreso y resultado derivados                              |
| MissionCard / MissionEditor / CompletionModal / ExecutionContextFields / ExecutionAgendaFields      | Reemplazar composición                                    | Plan es consulta de ejecuciones; crear plan, iniciar, cambiar/corregir contexto, finalizar o registrar pasado con distinto verbo y feedback común                                                 |
| QueueView / QueueMoveButton / QueueDeviceButton / QueuePositionControl / RotationRecommendationItem | Reemplazar composición                                    | Lista normal legible, revisión global independiente, edición de prioridad contextual; posición/pin en hoja Orden; asignación en hoja Contexto; sugerida no modifica orden                         |
| DeviceCard / DeviceEditorModal / DeviceRelationsModal / CompatibilityMatrix / PlatformsView         | Reemplazar composición                                    | Recursos físicos, entornos y plataformas separados; compatibilidad por regla, preview de referencias/cambios, acciones por lote, no muro de checkboxes                                            |
| DashboardView / EmptyCard / DashboardStyles                                                         | Adaptar                                                   | Continuar, decidir y crear; esconder secciones no habilitadas, vacíos con acción, no duplicar biblioteca, datos desconocidos no «0 h»                                                             |
| ScheduleView / CalendarDayActions / HistoryView / HistoryRows / HistoryJourneyModal                 | Reemplazar composición                                    | Calendario opcional, historial única lectura de hechos; revisar contexto y editar corrección desde el detalle sin crear misiones paralelas                                                        |
| SettingsIndex / SettingsView / WorkspaceManagement / PortabilitySettingsSection / IntegrityReport   | Reemplazar agrupación                                     | Más: Espacios y capacidades, Catálogos, Preferencias, Datos y diagnóstico; un editor para cada entidad, sin entradas duplicadas                                                                   |
| HelpTooltip, UndoToast, sessionViewState, useReorderAnimation                                       | Adaptar                                                   | Feedback local y status global opcional; tooltip solo complemento; no depender de hover para error/acción; preferencias de presentación efímeras                                                  |

## Hallazgos concretos

1. En LibraryActivityCard el último botón repite abrir/gestionar, la card sólo
   muestra dos plataformas y separa contadores de cero; al envolver títulos y chips
   la altura de acciones diverge. Pasar a estructura de filas estables (figura,
   título, origen si consta, estado, acción de prioridad). Una card no tiene dos
   superficies de apertura; el selector es hermano, no hijo de button.
2. QueueDeviceButton mezcla modo automático, dispositivo sugerido y selección en
   un solo botón; a su lado ya existen mover, prioridad y pin. Modo revisión y
   hojas separadas evitan añadir tres filas a cada tarjeta. En revisión los
   controles se muestran en su propio contexto, no permanentemente.
3. DeviceEditorModal / DeviceRelationsModal / CompatibilityMatrix colocan edición y
   compatibilidad extensa juntas. La operación «retirar» no debe ser un delete
   discapacitado con contador. Primero elegir intención, luego destino/compatibilidad,
   luego preview de clases de referencia. No repetir reglas de Steam por juego.
4. Los campos de contexto requieren explicación cuando no hay combinaciones; cambiar
   Windows por Bazzite en el mismo equipo no equivale a mover licencia o historial.
   El error se muestra en el selector y al guardar; la persona puede crear catálogo,
   elegir otro contexto, declarar no registrado/no aplica o guardar plan pendiente.
5. En espacios genéricos el vocabulario traducido no oculta copias/dispositivos.
   Ahora capabilities controla exposición; datos existentes accesibles en ajustes,
   no eliminados al ocultar una capacidad.

Ver [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), [USER_FLOWS.md](USER_FLOWS.md) y
[prototipo sintético](prototype/index.html). Ninguna pieza de runtime fue cambiada.
