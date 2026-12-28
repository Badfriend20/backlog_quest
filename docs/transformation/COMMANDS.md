# B1 · Contratos funcionales de operaciones e invariantes

Los nombres son intención de dominio, no firmas/arquitectura obligatorias. B3 elige
tecnología y división. Se distinguen invariantes del documento de restricciones de
operación: una preferencia existente inválida operativamente por retiro puede ser
válida documentalmente (debe mostrar reparación); no se contradice integridad
referencial ni se confunde contexto histórico con autorización actual.

## 1. Protocolo de comando

- Entrada: espacio/revisión esperada, intención, IDs seleccionados o draft de altas
  contextuales y decisión explícita de consecuencias. No tomar datos de otro espacio
  ni de una proyección derivada editable. Validación devuelve motivos y posibles
  soluciones en ruta/campo (texto por vocabulario, código semántico estable).
- Preview de operaciones de impacto: lista de cambios por clase (elementos y refs
  **únicas**, directas, anteriores, históricas, preferencias, plantillas/filtros,
  dependencias, afectados/excluidos, conflictos) con acción elegida y consecuencias.
  No contar misión derivada como otra ejecución; para lectura, no guardar preview.
  Confirmar sobre revisión vigente; si cambió, recalcular y pedir confirmación si
  cambio material. Sin inferir compatibilidad, cross-save, equivalencia ni propiedad.
- Ejecutar: proponer documento completo siguiente, validar antes de publicar,
  verificar invariantes referenciales/semánticas y reglas de transición (incluidos
  permisos de archivo, compatibilidad de futuro, elección del usuario).
  Altas anidadas dependen del draft (padre/catálogo/relaciones una transacción);
  Cancelar abandona draft, no crea entidades auxiliares. Si una alta se guarda
  independientemente, acción intencional y feedback explícito, no efecto sorpresa.
- Guardar atómico con control de revisión/concurrencia. Solo publicar estado y
  cerrar editor después de confirmar escritura; fallo retiene draft y estado
  anterior completo. Sin efecto oculto que guarde una versión no validada.
- Deshacer con revisión: acción inversa transaccional o snapshot fiable del alcance
  (B3 define persistencia/tecnología y retención). Si otra acción invalidó el undo,
  explicar conflicto, no pisar cambios nuevos ni prefs ajenas por defecto. Operaciones
  irreversibles requieren backup exportable y confirmación clara. Bitácora si aporta
  explicación; nunca contador alterno ni segundo historial de ejecución.
- Salida conceptual `success/revision/changedIds/message/undo`, o error
  `code/path/message/choices`; error de validación no es “excepción sin salida” de UI.
  Seleccionar acción de reparación contextual, mantener foco y borrador; B2 define
  diseño. Éxito no equivale a haber hecho una ejecución futura.

## 2. Casos de uso y consecuencias

| Comando conceptual                           | Entrada/precondición                                                                                             | Efecto y protección                                                                                                                                                                  | Casos       |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| createActivity / editActivity                | Título, metadatos/draft; identidad estable                                                                       | Sin hijos, agenda o lista obligatorios; no cambia otro acceso/ejecución por editar propiedad; dependencia DAG                                                                        | AC-01–05    |
| addToList / removeFromList / chooseIntent    | Actividad existente, intención, acción explícita                                                                 | Una entrada por dueño; append, compactar al sacar, preview de pins afectados; no crea partida                                                                                        | AC-17–18    |
| addPart / addAccess / updateRelation         | Alta contextual, entidad/propietario y catálogo; relaciones opcionales                                           | Una transacción con alta/reutilización, no inferencia por nombre ni duplicar copia por OS                                                                                            | AC-04–05    |
| defineCompatibility / resolveContext         | Nueva regla o excepción explícita, selección vigente                                                             | Evaluar inventario y políticas; preview de contextos válidos/pendientes; no reescribir hechos pasados                                                                                | AC-10–11    |
| scheduleExecution                            | Ámbito completo/parte, contexto opcional válido referencialmente, agenda opcional                                | planned, no uso; intención futura con bloqueos visibles, valida colisión si agenda; ninguna fecha de uso falsa                                                                       | AC-06,29    |
| startExecution / continueExecution           | Nueva o ID existente, gate y contexto compatible (o contexto no registrado/no aplicable), continuidad confirmada | active; cuando planned/paused, mismo ID, progresos intactos; inicio real si conocido; snapshot factual, no duplicar misión                                                           | AC-06–08    |
| pauseExecution / deferIntent                 | Actual e intención                                                                                               | paused si se pidió, conserva ejecución, agenda dormida; later/deferredUntil modifica futuro solamente                                                                                | AC-07,17,29 |
| changeExecutionContext                       | Ejecución en uso, contexto nuevo y continuidad real                                                              | Segmento previo congelado; nuevo snapshot, fecha real de cambio (si conocida); si otro acceso progreso separado/desconocido elegir nueva ejecución o confirmar continuar, no inferir | AC-07–08    |
| correctExecution                             | Ejecución pasada/abierta, corrección especificada y explicación                                                  | Cambia únicamente hecho erróneo; conserva ID, historia válida, sin uso ni segmento ficticio; recalcula crédito si se corrigió resultado                                              | AC-08–09    |
| closeExecution / recordPastExecution         | Scope, outcome, credit, fecha conocida, intención futura explícita si cambia                                     | Cierra o registra (sin agenda activa) y recalcula conteos; basta dato conocido, no inventar contexto/fecha; no duplicar partida de plan existente al cerrar                          | AC-08–09    |
| recordSession / correctSession               | Actividad, ejecución opcional ya usada, día/minutos o nota real, contexto factual opcional                       | Una sesión con snapshot si contexto; no cargar minutos de agenda, deduce uso solo si contexto y fecha registrados                                                                    | AC-09,19,30 |
| changePriority                               | ID actividad o recurso, nivel semántico                                                                          | Modifica solo autoridad elegida; consulta ranking se recalcula, no mueve cola ni cambia contexto                                                                                     | AC-17,19    |
| changeAssignment                             | Actividad/selección, auto/fixed y contexto de futuro                                                             | Preview de compatibles y pendientes; fixed restringe ejes concretos, nunca altera historial o pin                                                                                    | AC-11,18    |
| moveEntries / togglePin                      | IDs y posición objetivo, alcance de selección filtrada                                                           | Mantener puestos fijados por movimientos (incl. lote), ordenar libres; si no se puede mover, explicar; no modificar por ordenar vista                                                | AC-17–18    |
| renameCatalog                                | ID, nombre/alias                                                                                                 | Conserva ID, no reescribe snapshot; warning de similitud no auto-merge                                                                                                               | AC-15       |
| mergeIdentity                                | Origen(es), destino y confirmación de misma entidad real, resolución de conflictos                               | Reconciliar campos/reglas, mover refs completas y deduplicar; historia remapea identidad si realmente misma, etiquetas/env/fechas/resultados intactos                                | AC-12,15    |
| transferFuture                               | Origen/destino distintos, alcance seleccionado y validación compatibilidad                                       | Solo intención/reglas/preferencias que el usuario confirmó, no cambiar historicId/snapshot/crédito ni copiar soporte no confirmado                                                   | AC-13–14    |
| retireEntity                                 | Entidad y vista de impacto                                                                                       | Retira nuevas selecciones, asignaciones existentes pendientes, ejecución abierta se resuelve explícitamente; no elimina el catálogo ni historia                                      | AC-13–14    |
| deleteEntity                                 | Preview y confirmación; referencias vivas resueltas                                                              | Borrar entidad y actualizar dependencias/refs futuras en una transacción. Cerradas/segmentos/sesiones conservan ID histórico y snapshot, no bloquean solas                           | AC-14–15    |
| archiveActivity / deleteActivity             | Ver impacto en dependencias, cola y abiertas; backup si destructivo                                              | Archivar excluye futuro sin cerrar ejecución; eliminar requiere decisión explícita sobre historia/relaciones/dependencias; no dejar vínculo vivo roto                                | AC-05,09,14 |
| setAgenda / changeAgendaException            | Selección, pares únicos e intervalos/duración válidos                                                            | Preview de coincidencias, resolver por horario/reemplazo confirmado; paused/closed no proyectan; nunca inferir uso ni desplazar sin aviso                                            | AC-29       |
| createSpace / reuseCatalogs / duplicateSpace | Nombre/perfil, scope copia elegido, preview                                                                      | ID nuevo, mapa completo y cerrado; solo valores permitidos, no historia salvo duplicar explícito todo; no cruzar espacios                                                            | AC-01–03,23 |
| importSpace / importBundle / export          | Documento v6, validación, alcance explícito, privacidad                                                          | No lector v5; reemplazo/creación/selección confirmados; export sin estado efímero ni mutar datos; fallo conserva original                                                            | AC-23–27    |
| undo / recover                               | Revisión y operación previa/backup válido                                                                        | Atómico, validado, seguro ante almacenamiento/cambio concurrente; no restaurar sobre cambios nuevos sin preview                                                                      | AC-16,24    |

## 3. Catálogo de referencias de ciclo de vida

El inventario se calcula al solicitar acción (no contador persistido). Una relación tiene
propietario, ruta/ID, tipo (viva, intención, hecho histórico o derivada), efecto y resolución.
Clases:

- Recursos: catálogo, platformPolicy/accessPolicy match y presets, contexto preferido
  de cola, contexto actual de ejecución abierta, sesiones/closed/segmentos anteriores,
  filtros guardados. Entornos: mismas clases + environmentIds de los recursos.
- Plataforma/método: acceso actual y preset de acceso, reglas de plataforma, filtros;
  contexto de ejecución usa acceso. La plataforma histórica se consulta del snapshot
  y no se cambia en rename/transfer. Si acceso se desvincula, las descripciones
  históricas siguen disponibles. Parte: scope de ejecución actual/pasada de su dueño,
  metadata/presets por título, no dependencia en título. Acceso: contexto actual/cola
  de su actividad e históricos; nunca de otra actividad.
- Franja: perfil de franjas, preferencia cola, agenda de open, plantilla, histórica
  (snapshot labels); no eliminar calendario entero por borrar nombre de franja.
- Actividad: dependencias entrantes, cola, ejecuciones/sesiones/partes/accesos propios,
  eventos históricos. Ejecución: sesión vinculada, evento; identificar decisión sobre
  historia/sesiones al borrar ejecución (desvincular sesión con datos preservados o
  eliminación destructiva confirmada, nunca arrastrar sin aviso).
- Alias y nombres no son relaciones, conservar nombres anteriores como búsqueda si
  corresponde, no fusionar por coincidencia. Las vistas de misiones, plan, dashboard,
  estadísticas y recomendaciones se recalculan; no se incluyen como referencias vivas.

Preview de fusión de recursos con 85 accesos afectados informa cantidad de reglas reales,
compatibilidad heredada y excepciones, no 85 cambios ficticios ni un arreglo por título.
Fusión de mismo equipo combina inventario de entornos confirmado, unifica referencias
históricas de identidad manteniendo snapshots; conflictos de prioridades, reglas
equivalentes opuestas, ámbitos/licencia y selección de destino son decisiones de una
transacción, no sobrescrituras silenciosas. Reasignar a otro equipo jamás autoriza
agrupar usos de ambos. Retirar excluye futuro aun estando en Lista; el usuario ve
qué reparar. Hard delete exige resolver referencias estructurales, pero histórica
sin referencia actual se mantiene por snapshot/ID histórico y no bloquea.

## 4. Invariantes y verificación

| ID  | Regla de integridad documental                                                                                                                                                                       | Evidencia B1                                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| I01 | Identidad durable única por espacio y no reciclada; IDs de dueño constantes en continuación                                                                                                          | validador rechaza duplicado transversal; no-reutilización por probar en comandos    |
| I02 | Todos los vínculos vivos existentes; históricos huérfanos permitidos con contexto/snapshot, sin inferencia                                                                                           | ejemplo closed con recurso eliminado y rechazo de vínculo vivo ausente              |
| I03 | Tipos y propietarios correctos en scope/access/session/queue/refs históricos que aún existen                                                                                                         | contraejemplos cross-activity y tipo equivocado                                     |
| I04 | Reglas selectivas inequívocas por match, no duplicados; resolver por niveles y especificidad; deny empate, hard constraint primero                                                                   | 15 casos de política y rechazos de regla duplicada/dangling                         |
| I05 | Duración positiva y min<=max, horas de franja válidas si definidas; plan no cuenta uso                                                                                                               | schema + oráculo de duración; prueba de calendario B5                               |
| I06 | Par weekday/slot, on/slot y snapshot slotId únicos; agenda viva refiere franja existente                                                                                                             | schema y contraejemplo exception duplicada                                          |
| I07 | Fechas ISO y orden cuando se conocen, timestamp comparable por instante, sesión dentro de límites conocidos si vinculada                                                                             | ejemplo historial sin fecha, rechazos de fechas inválidas/invertidas                |
| I08 | Meta única por periodo/métrica, preferencia y preset ref válida; datos tipados y no fuente espejo                                                                                                    | comprobación estática de refs/metas; efectos por probar                             |
| I09 | Dependencias sin self/ciclo y destino existente                                                                                                                                                      | contraejemplos de self y ciclo; disponibilidad futura B5                            |
| I10 | Campos select con elección de options y valores del tipo, medida sin inferencias                                                                                                                     | schema y contraejemplo select fuera                                                 |
| I11 | Sesión es hecho no vacío, contexto y snapshot juntos, no vinculada a planned                                                                                                                         | contraejemplos de sesión vacía, owner y plan                                        |
| I12 | Una entrada por actividad, array como único orden, pin/assignment independientes; fixed con ID concreto                                                                                              | schema, rechazos de duplicado/fixed nulo; operaciones de movimiento B5              |
| I13 | Documento/paquete versionado, IDs de espacio únicos, sin relaciones cruzadas, campos cerrados                                                                                                        | 11 JSON y bundle, rechazo de versión antigua/proyección espejo                      |
| I14 | Estado/resultado/credit coherente, plan no tiene hechos de inicio/cierre/snapshot; historial factual preservado                                                                                      | schema y contraejemplos de estados, 6 comparaciones merge/transfer/crédito          |
| I15 | No atribuir tiempo ni contexto sin evidencia, crédito = hechos; ranking y selectores no mutan datos                                                                                                  | ejemplo de ausencia de fechas/minutos, acreditación histórica calculada; ranking B5 |
| I16 | Toda operación persistente atómica y revisionada, privacidad/undo correctos, preview firme                                                                                                           | especificado; implementación/pruebas B3–6, no ejecutado                             |
| I17 | Start/continue solo si elegibilidad/compatibilidad conocidas o contexto no aplica; restricciones duras y dependencias, retirement no elegible; corregir y registrar pasado no están sujetos a futuro | oráculo parcial de compatibilidad, comandos/elegibilidad B4–5 pendientes            |
| I18 | Agenda de planned/active solamente proyecta; resolver ocupación y excepciones por confirmación, conservar histórico                                                                                  | especificado; calendario y proyecciones B5 pendientes                               |
| I19 | Fusiones solo identidad equivalente; transferencia distinta futura, preserve snapshots/credit/fechas/env, sin vínculos vivos huérfanos después de borrar                                             | ejemplos de antes/después, verificación de 6 hechos; operaciones y conflictos en B4 |
| I20 | Una sola autoridad de prioridad/estado/orden/progreso, sin almacenamiento de proyecciones, sesiones/agenda separadas                                                                                 | schema cerrado; pruebas de arquitectura B3 y coherencia runtime B4–5                |

Casos a implementar además de ejemplos: duplicar/cancelar alta contextual con datos vacíos;
corrección vs cambio real vs nueva licencia; cerrar parte y actividad sin double credit;
sesión real sin contexto; disponibilidad futura y fecha de referencia; editar en
grupo con pins/retiro/compatibilidad desconocida y preview obsoleto; fusión con 85 refs
sintéticas, conflictos de reglas y recuperación si falla escritura; importar/exportar
espacio, paquete, cuota, corrupción, privacidad, dos pestañas, cambio de espacio y PWA
offline. Casos de accesibilidad/UX y rendimiento conforme ACCEPTANCE. Las colisiones
de agenda, selección/tie del ranking y deshacer son reglas de **comando** a probar;
no se afirma que un verificador estructural de JSON las ejecute.

## 5. Error accionable (contrato lógico, redacción B2)

| Código                                                 | Situación                                                       | Opciones de resolución                                                                                       |
| ------------------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| REQUIRED_TITLE / INVALID_VALUE                         | Falta nombre o valor inválido / tipo                            | Señalar campo, validar y corregir                                                                            |
| MISSING_REFERENCE / WRONG_OWNER                        | Relación viva ausente o de otra actividad/espacio               | Elegir existente, crear en draft, retirar vínculo si opcional; no usar ID ajeno                              |
| COMPATIBILITY_UNKNOWN / INCOMPATIBLE                   | Regla/política desconocida, denegada o entorno no vinculado     | Ver motivo, elegir otro contexto o permitir excepción/vincular de forma explícita y válida                   |
| UNAVAILABLE / DEPENDENCY_BLOCKED / RETIRED             | Fecha, acceso, catálogo, actividad o dependencia bloquea futuro | Mostrar condición concreta; replanificar, resolver disponibilidad, reparar preferencia; no reescribir pasado |
| CONTINUITY_UNCONFIRMED                                 | Acceso/contexto nuevo y no consta mismo progreso                | Continuar explícitamente si real, iniciar otro, corregir dato incorrecto o cancelar                          |
| PINNED / SELECTION_CONFLICT                            | Movimiento protegido o parte de selección incompatible          | Liberar pin si quiere, seleccionar posiciones libres/reducir selección con vista previa                      |
| AGENDA_CONFLICT                                        | Regla/fecha/franja coincidente                                  | Seleccionar otra, reemplazar confirmado, guardar sin horario (no cerrar misión)                              |
| IDENTITY_CONFLICT / LIVE_REFERENCES                    | Fusión/transfer/deletion con colisión o vínculos estructurales  | Resolver destino por clase, retirar, mantener historia, confirmar decisiones; no exigir 85 ediciones         |
| STALE_REVISION / UNSUPPORTED_FORMAT / CORRUPT_DOCUMENT | Cambió documento o respaldo inválido/version distinto           | Volver a preview, no pisar respaldo, exportar/reparar copia por separado                                     |
| STORAGE_WRITE / UNDO_CONFLICT                          | Falló escritura o deshacer alcanzaría cambios recientes         | Mantener draft, reintentar/liberar espacio/exportar/restaurar explícitamente                                 |

No usar error code como texto técnico ni deshabilitar botón sin mostrar razón; B2 hace
visible la situación en la intención del usuario y no ensucia las tarjetas normales.
