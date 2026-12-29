# B1 · Plan de correspondencia v5 → v6

**Especificación conceptual B1.** La herramienta puntual B6 y su estado de prevalidación
se documentan en [B6_CONVERSION.md](B6_CONVERSION.md). Fuente:
documento canónico v5 de 4.0.6, tipos de `shared/kernel/quest.ts`, serialización
y auditoría privada B0 (respaldo del 28-12-2026). El mapa cubre también capacidades
opcionales aunque no se usen en ese archivo. No trasladar objetos legacy de runtime.
B6 recibe el respaldo más reciente, valida, resuelve casos reales y produce otro
archivo; v5 original intacto, ningún dato personal en repositorio. No admitir v5
en el importador ordinario de 5.0.

## Correspondencia de identidad y hechos

| Origen v5                                                                    | Destino v6                                                                                 | Criterio                                                                                                                                                                                    |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| format, schemaVersion, meta, contenedor de espacio                           | format/schemaVersion 6; space id/name/createdAt/updatedAt/source/notes/archived            | conservar metadatos reales y separar identidad; paquete si varios espacios                                                                                                                  |
| catalogs.channels (name/cover/active)                                        | catalogs.platforms (retired inverso de active)                                             | fuente de biblioteca/canal, no sistema operativo implícito                                                                                                                                  |
| catalogs.resources (id/name/kind/active/cover/notes/priority)                | resources físicos, priority y retired                                                      | separar hardware de entornos; mapear prioridad por semántica, no nombre                                                                                                                     |
| nombres de máquinas con sufijos de OS                                        | resources + environments + environmentIds                                                  | Q11 confirma identidad física y entornos; no unir dos equipos por modelo                                                                                                                    |
| channels.compatibleResourceIds                                               | platform.compatibility                                                                     | convertir vínculos confirmados a allow; elegir default deny solo si límite explícito; lista ausente/ambigua unknown. No inferir compatibilidad universal                                    |
| accessMethods, resourceKinds, ownershipDisplayRules                          | accessMethods con displayLabel/hideLabel; kind de recurso                                  | conservar etiquetas personalizadas; crear ID estable por valor; no confundir wishlist con licencia                                                                                          |
| statuses, queueStates, priorities                                            | estados semánticos, priorityDisplay, vocabulary                                            | no importar catálogo de estados mutables como regla de negocio; resolver valores no estándar                                                                                                |
| activities id/title/type/cover/private/favorite/archived/notes/tags/priority | mismos hechos, kind=type, archived y priority explícitos                                   | IDs reutilizables si válidos; de otro modo mapa único; nada por nombre/título                                                                                                               |
| status/availableFrom/dependencies                                            | availability, availableFrom, dependencyIds, ejecuciones, queue                             | separar barrera, intención y ejecución; conservar fechas; detectar inconsistencia                                                                                                           |
| contents (id/title/type/notes/retired/status)                                | parts (kind=type, retired, notes), scopes y hechos históricos                              | no crear partes artificiales; finished/completed conocido sin recorrido: historicalFacts de parte; no duplicar si existe cierre atribuido; estado activo sin ejecución: excepción a revisar |
| accesses (id/channelId/accessMethod/status/notes/resourceIds)                | accesses, platformId/methodId/availability/notes, compatibility                            | distinguir licencia/edición real vs duplicado por equipo; método de acceso no afirma disponibilidad; reglas heredadas, conservar excepciones confirmadas                                    |
| access.priority / activity.suggestedSession / access.idealSession            | prioridad de actividad y preferencia/estimación de agenda, notas si no convertible         | no mantener ranking de copia aparte; si contradice prioridad de actividad, revisar; texto libre no se convierte a duración inventada                                                        |
| access.crossCopyProgress                                                     | continuidad explícita de ejecución y cambio de contexto                                    | shared/separate/partial/unknown es conocimiento para decidir, no prueba de que dos recorridos sean uno; preservar dato explícito relevante en notes y decidir antes de cambiar contextos    |
| journeys.id, ordinal, notes, scope                                           | executions.id/label/notes/scope                                                            | conservar ordinal conocido como etiqueta, no usar como ID; content→part; no duplicar con misión                                                                                             |
| journeys.state, startedOn, endedOn, completion                               | execution.state, startedOn, closedOn, result                                               | distinguir planned/active/paused/closed; deferred como intención/pausa según hecho; resultado y crédito explícitos; no fechar hoy una fecha nula                                            |
| journeys.context / previousContexts / snapshot                               | context, previousContexts, snapshot                                                        | resolver IDs de acceso/recurso/entorno con mapa; conservar nombre histórico; no inferir OS si desconocido; no trasladar snapshots de uso a planned; fechas de segmentos solo si constan     |
| journeys.agenda (slots, durationMin/Max, exceptions)                         | agenda.recurrences, estimate, exceptions                                                   | mapear día y slot, preservar excepciones, minutos explícitos; agenda de cierre no futura ni sesión real                                                                                     |
| progress.checkpoint/lastPlayedAt/untrackedCompletions (y progreso medido)    | progress.checkpoint/measure, historicalFacts                                               | no sumar contador calculado y cierres; ultimo uso registrado separado si no atribuido; si fecha real no consta omitir                                                                       |
| sessions / goals / customFields / measuredProgress                           | sessions, goals, customFields tipados, progress.measure                                    | no inferir sesión a partir de agenda; preservar fechas/duración/referencias conocidas y tipo/valor; parsear valor solo sin pérdida                                                          |
| queue.activityId/position/pinned/pinnedPosition                              | planning.queue array ordenado, pinned                                                      | reproducir orden manual visible consistente; resolver pin contradictorio, no persistir posición duplicada; no crear fila para todo por defecto al usar v6                                   |
| queue.state/replayIntent/availableFrom/deferredAt/reason                     | intent, repeatPreference, deferredUntil cuando existe fecha futura explícita, notes y gate | no interpretar fecha de aplazamiento histórico como fecha de reanudación; estado derivable no se copia, dependencia/fecha explican el bloqueo                                               |
| queue.preferredAccessId/preferredResourceId/deviceFixed/preferredSlotId      | assignment mode/context, preferredSlotId                                                   | fixed solo si intención explícita y ID válido; una preferencia no fija es auto; discrepancias no se arreglan adivinando                                                                     |
| events id/type/gameId/missionId/at/description                               | events id/kind/activityId/executionId/at/description                                       | mapear referencias, conservar relato; no computar terminaciones ni uso de bitácora                                                                                                          |

### Distinciones que se verifican por actividad

- Estados v5 pending, wishlist/no disponible, en curso, terminado, bloqueado, repetición
  y archivo pueden referirse a ejes distintos. Separar con evidencia de acceso, contenido,
  recorrido y cola; si un estado afirma terminación sin recorrido ni contador, preservar
  hecho conocido o marcar contradicción para revisión. No convertir todos a un mismo enum.
- Reconciliar completions y replays derivados, créditos de recorrido y agregados no
  atribuidos, incluyendo partes. Un DLC completado no implica otra campaña. Los recorridos
  abandonados sin crédito conservan resultado. No inventar fechas/duración/recursos.
- Fusionar duplicado físico solo cuando Alberto confirma que es la misma unidad;
  reidentificar relaciones/snapshots de esa identidad sin afirmar entorno nuevo.
  Transferir uso futuro a una máquina distinta **no reescribe** uso histórico; retirar
  y corregir asignaciones con vista de impacto. Una etiqueta que contiene Windows
  o Bazzite puede ser evidencia, no regla de unión por coincidencia de texto.
- No agregar licencias que no constan ni suponer que toda plataforma funciona en todo
  entorno. Grupos de accesos con políticas distintas no se consolidan automáticamente;
  un conflicto de disponibilidad/propiedad va al informe de excepciones.

## Preferencias, catálogos auxiliares y extensiones

| Origen v5                                                                  | Destino v6                                          | Criterio                                                                                                                   |
| -------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| vocabularyProfile/customVocabulary                                         | profile/vocabulary y capabilities                   | traducción de términos; elegir capacidades por datos/uso, no forzar gaming                                                 |
| slotProfiles/activeSlotProfileId/secondarySlotLabel/flexibleSlotLabel      | slots, planning.slotProfiles/preferredSlotProfileId | nombres independientes por perfil y referencias válidas; no inventar horario                                               |
| queueDisplayCount/deferPosition/scheduleWeeks/weekStartsOn/autoSuggestNext | planning settings                                   | preservar significado si corresponde; B5 confirma límites/defaults                                                         |
| rotationWeights                                                            | planning.weights                                    | reconciliar conceptos, no asumir que pesos numéricos tienen mismo efecto; B5 decide fórmula                                |
| settings.rules                                                             | planning.ruleNotes                                  | intenciones textuales no se convierten a código ni ejecutan                                                                |
| theme/customTheme/savedThemes/fontScale/motionPreference/compactCards      | appearance                                          | traducir colores/tipo y densidad a tokens semánticos de B2, revisar contraste; no arrastrar estilos de vista               |
| ownershipDisplayRules                                                      | catálogos accessMethods                             | texto y ocultación de etiqueta, no cambiar estado de acceso                                                                |
| quickCopyPresets/quickCopyPresetsReady                                     | presets.access                                      | plantillas de alta sin ID de copia; traducir contexto/reglas, preservar notas; flag de inicialización fuera                |
| activityTemplates/missionTemplates                                         | presets.activity/agenda                             | nuevas partes sin IDs ni historia; mapear referencias a catálogo; crear IDs al aplicar; no duplicar recorridos             |
| smartCollections                                                           | savedViews                                          | filtros tipados, sin materializar actividades, resolver IDs; guardar explícitamente, no importar falsa colección de copias |
| queueFilters, activeView, selección UI, paginación                         | estado efímero nuevo                                | salvo filtro explícitamente guardado; no forma parte de respaldo portable                                                  |
| dashboardModules/showTooltips/hidePrivateByDefault                         | preferencias semánticas                             | mantener intención si existe módulo/etiqueta equivalente                                                                   |
| periodGoals                                                                | settings.periodGoals                                | periodo/métrica/objetivo; conservar unidades y hechos; no recalcular a otra métrica                                        |
| confirmDestructiveActions                                                  | política de comandos                                | no hacer opcional confirmación por impacto; sustituir preferencia por preview y recuperación                               |
| claves storage/cache/IDs de pantalla, presetsReady, estado derivado        | no migrar                                           | infraestructura nueva, sin espejo ni legado                                                                                |

Q07: las extensiones F02/F15/F16/F17/F36–38/F46/F49/F50/F56/F61 tienen
representación cuando contienen datos útiles; su UI y transporte selectivo no
están aprobados por existir campos. B2–B6 deciden equivalencias, diferimiento o
retiro explícito sin perder hechos. Todo campo no reconocido o valor no mapeable
se contabiliza como excepción, nunca se descarta silenciosamente.

## Protocolo de conversión de B6 (fuera del runtime)

1. Recibir el último v5 y comprobar versión, integridad, hash/respaldo inmutable.
   Extraer inventario agregado por espacio; no incluir título ni rutas privadas en docs.
2. Construir tabla de correspondencias ID antigua→nueva por dueño/tipo, confirmar Q11:
   identidades físicas/OS, accesos ambiguos, conflictos de prioridad/compatibilidad,
   créditos de terminación, snapshots y fechas. Resolver con Alberto, no asumir.
3. Transformar una copia mediante herramienta puntual externa. Producir v6 y un
   informe de cada campo: mapeado, derivado no persistido, preservado, revisado,
   retirado con motivo aprobado. Cero referencias vivas rotas, cero pérdidas no resueltas.
4. Validar schema/invariantes, round-trip por importador real B3 y comparación
   de hechos (actividades, accesos reales, partes, cierres/credit, uso, fechas,
   notas/privacidad, dependencias, orden/pins y preferencias).
5. Entregar archivo nuevo de manera privada, sin subirlo a Git; no publicar hasta
   que corte/rollback y aceptación acordados en B6 estén satisfechos.

No se ha ejecutado ningún script de conversión del respaldo real en B1.
