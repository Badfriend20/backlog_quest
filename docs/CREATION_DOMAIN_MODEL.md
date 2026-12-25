# Modelo objetivo de creación y relaciones

**Bloque 1 — 24-12-2026; altas conectadas en bloque 2.** Contrato de dominio implementado en
`src/features/backlog/domain/model/`. No es todavía el esquema persistido por la aplicación.
Se desarrolla en `refactor/creation-domain`; la interfaz, el almacenamiento y los flujos
publicados permanecen intactos hasta integrar un incremento completo. No se mantienen dos
contratos por compatibilidad: el existente se sustituirá en el corte funcional.

## Decisión

La actividad es el agregado, no la copia, el contenido ni la misión. Un recorrido es la única
fuente de verdad de una ejecución y puede estar planificado, activo, pausado, aplazado o cerrado.
La agenda es opcional e interna al recorrido. Las misiones son una vista de los recorridos
activos y planificados, no otra tabla que deba sincronizarse. Las sesiones registradas son hechos
diferentes de las sesiones previstas.

```mermaid
flowchart TD
  S[Espacio] --> A[Actividad]
  S --> L[Lista ordenada: intención futura]
  S --> K[Catálogos compartidos]
  A --> C[Contenidos opcionales]
  A --> V[Accesos opcionales]
  A --> J[Recorridos]
  V --> K
  J -->|Si aplica| C
  J -->|Si aplica| V
  J -->|Si aplica| K
  A --> H[Sesiones reales]
  H -->|Vínculo opcional| J
  J --> P[Agenda opcional]
  J -.-> M[Misión: vista derivada]
  J -.-> I[Historial: vista derivada]
  L --> A
```

| Entidad         | Responsabilidad                                                                                | Ejemplo                         |
| --------------- | ---------------------------------------------------------------------------------------------- | ------------------------------- |
| Actividad       | Identidad común, catálogo, metadatos y hechos generales                                        | Un juego, un libro, un proyecto |
| Contenido       | Subdivisión real de una actividad                                                              | DLC, capítulo, módulo           |
| Canal           | Entorno, formato o servicio; restricciones generales opcionales                                | Steam, Nintendo, papel          |
| Forma de acceso | Condición de acceso reutilizable                                                               | Propio, préstamo, suscripción   |
| Acceso          | Instancia concreta que pertenece a una actividad, con etiqueta y restricciones si se necesitan | Mi licencia de Steam            |
| Recurso         | Equipo, medio, espacio o herramienta utilizado                                                 | Ally, laptop, consola           |
| Recorrido       | Ejecución con ámbito, contexto, estado, historial de cambios, agenda opcional                  | Campaña comenzada hoy           |
| Sesión real     | Fecha y minutos efectivamente registrados, con recorrido opcional                              | 45 minutos de lectura           |
| Lista           | Orden, preferencia e intención futura; no copia el estado del recorrido                        | Próximo, repetir, quizá         |
| Misión          | Proyección, no dato adicional                                                                  | Recorrido activo o planificado  |

## Relaciones e invariantes

- Crear por nombre basta. No se genera una copia, un contenido principal, un recurso ni una
  misión implícita. La entrada de lista se crea en la misma operación.
- Ámbito por defecto: actividad completa. El contenido se elige solo si existe una división
  significativa. Un contenido histórico desconocido puede describirse por texto al registrar
  una ejecución cerrada; no se convierte automáticamente en contenido vigente.
- El contexto puede no existir; campo omitido significa no registrado, `null` significa
  explícitamente no aplicable. Se rechazan referencias vacías, inexistentes, ajenas o
  incompatibles. La regla de recursos compatibles es intersección de canal y acceso: ausencia
  hereda/no restringe; lista vacía no habilita ningún recurso. No se exige elegir recurso o
  acceso para iniciar, ni siquiera en videojuegos; la UI podrá recomendarlo sin bloquear.
- Cada acceso y recorrido tiene identidad inequívoca en el espacio; contenidos y sesiones
  pertenecen a su actividad. El orden de Lista se representa por posición, no por otro estado.
- Los catálogos son propios del espacio. Retirar acceso o contenido no borra su historia;
  se impide retirarlos si hay una ejecución activa o planificada que los necesita. Se pueden
  restaurar por identidad. La selección preferida de Lista no conserva un acceso retirado.
- Un acceso se registra para el mismo título sin duplicar actividad. No se supone que dos
  accesos comparten progreso. Al cambiar un acceso conocido en un recorrido iniciado se
  exige confirmar continuidad real. Completar datos desconocidos no se trata como transferencia.
  Cambiar un recurso conocido o confirmar una transferencia deja el contexto anterior
  y su descripción como hecho histórico.
- Un histórico cerrado tiene una descripción deliberada al cierre (snapshot); cambiar catálogo
  no reescribe su significado. La fecha pasada puede desconocerse. No se inventan fechas ni
  se reabre un recorrido terminado por coincidencia de título. Actualizar explícitamente un
  registro histórico erróneo será un caso de edición diferenciado.
- Las terminaciones y repeticiones se calculan. El cierre de un DLC no equivale a terminar el
  juego salvo declaración explícita de que esa ejecución lo completa. Un contador manual
  de terminaciones no atribuibles a recorridos conserva hechos agregados legítimos, sin
  duplicar terminaciones registradas. Repeticiones = terminaciones menos la primera, con
  mínimo cero. Los casos históricos con contadores contradictorios necesitan revisión.
- La agenda no se reserva al pausar/aplazar o cerrar. Si se reanuda después y hay conflicto,
  se rechaza la operación sin mover automáticamente otras misiones. Se permiten varios
  recorridos activos y sesiones sin agenda. Las fechas son días calendario `YYYY-MM-DD`,
  no timestamps ni sesiones inventadas. Los eventos puntuales previos al día de operación
  no bloquean una nueva planificación cuando se proporciona el día de referencia.
- El modelo incluye metas, progreso medido, notas, etiquetas, prioridad, disponibilidad,
  dependencias, portada, privacidad y campos personalizados como datos independientes.
  No confundirlos con estado de ejecución. Sus operaciones de edición completas, políticas
  de rotación y preferencias de visualización se integrarán en los siguientes bloques.

## Operaciones probables desde la interfaz

| Intención                                                     | Regla de dominio                                                            |
| ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Guardar actividad                                             | `createActivity`                                                            |
| Agregar licencia, contenido, canal, recurso o forma de acceso | `addAccess`, `addContent`, `addChannel`, `addResource`, `addAccessMethod`   |
| Iniciar desde cero                                            | `startJourney`, nuevo ID                                                    |
| Planificar sin empezar                                        | `planJourney`; cancelar una intención sin inicio con `cancelPlannedJourney` |
| Continuar                                                     | `resumeJourney`, ID seleccionado; mantiene primera fecha conocida           |
| Cambiar acceso/recurso                                        | `changeJourneyContext`, confirma continuidad cuando corresponde             |
| Pausar/aplazar                                                | `pauseJourney`                                                              |
| Organizar horario                                             | `setJourneyAgenda`; también permite quitarlo                                |
| Cerrar                                                        | `finishJourney`, resultado terminado/completado/abandonado                  |
| Registrar algo pasado                                         | `recordPastJourney`, sin misión activa ni citas                             |
| Registrar minutos reales                                      | `recordSession`, sin duplicar hechos                                        |
| Retirar/restaurar una relación                                | `retireAccess`, `restoreAccess`, `retireContent`, `restoreContent`          |
| Orden y preferencias futuras                                  | `moveQueueEntry`, `setQueuePreference`                                      |
| Consultar                                                     | `selectMissions`, `selectHistory`, `activityMetrics`, `queueDisplayState`   |

Los comandos son funciones puras: devuelven el nuevo estado o un error de dominio con código
estable; no modifican entradas, no escriben storage ni conocen componentes o vocabulario de
perfil. Un borrador compuesto de alta puede ejecutar varias operaciones sobre una copia y
confirmar únicamente si todas pasan. La transacción de interfaz y persistencia queda para el
bloque 2. `inspectModel` comprueba invariantes de documentos tipados; no reemplaza la validación
de estructura de JSON desconocido en la futura frontera de importación.

## Corte de datos, no adaptador permanente

La herramienta de diagnóstico `infrastructure/modelTransitionAudit.ts` identifica contradicciones
entre misiones y recorridos, referencias perdidas, números repetidos, falta de inicio, contadores
históricos divergentes y afirmaciones de continuidad que necesitan interpretación. Se ejecuta
sobre el formato existente sin escribirlo y **no realiza la conversión**. Una incidencia
`blocking` significa que no se puede elegir el dato canónico automáticamente; `review` significa
que hay que evaluar su significado antes de considerar concluida la transición.

| Datos vigentes                                                                    | Destino objetivo                                                                        |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `games`                                                                           | Actividades                                                                             |
| `contents`                                                                        | Contenidos significativos (no crear un principal artificial)                            |
| `copies`, plataformas/canales, dispositivos y formas de acceso                    | Accesos y catálogos normalizados                                                        |
| `playthroughs` + `missions`                                                       | Recorridos canónicos, agenda, contexto y snapshots; resolver desacuerdos explícitamente |
| `queue`                                                                           | Orden e intención/preferencias; estado calculado                                        |
| Progreso, contadores, eventos de actividad                                        | Hechos medidos, sesiones, metas o histórico verificable; no duplicar ni inventar hechos |
| Preferencias, perfiles, presets, colecciones, temas, rotación, múltiples espacios | Envoltura y adaptadores de espacio. Inventario y transición pendientes del corte.       |

Antes de adoptar el formato en la aplicación: validar JSON bruto, realizar respaldo exportable,
resolver incidencias sin inferir datos personales, convertir una sola vez con reporte de
entradas/resultados, comprobar invariantes por espacio y contrastar títulos, accesos, portadas,
fechas, notas, historial, minutos, orden, filtros y preferencias. No asignar versión de esquema
al núcleo de dominio todavía: se define al cerrar la envoltura del nuevo formato.

La comprobación automatizada usa seis perfiles de ejemplo públicos y datos sintéticos; no usa
el almacenamiento personal de Alberto. La herramienta se retira cuando termine el corte y
no supone compromiso de importación indefinida de versiones previas.

## Integración por etapas

En el bloque 2 las operaciones de catálogo, actividad mínima, acceso y contenido se conectaron a
los formularios existentes mediante la [transacción de creación](CREATION_FLOW.md). El resultado
se proyecta únicamente en los registros editados del documento de trabajo anterior; el almacenamiento
aún no es canónico y no hay dos documentos en paralelo. Las partidas, misiones, proyecciones y
agenda productivas aún consultan el modelo anterior. La conversión única, el cambio de envoltura
y la eliminación del puente permanecen pendientes. No se interpretan respaldos personales durante las pruebas.
Consultar el [seguimiento](CREATION_PROGRESS.md).
