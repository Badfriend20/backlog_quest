# B1 · Modelo de dominio canónico

Decisión de diseño del bloque 1. Es la semántica de la futura app 5.0 y del documento v6,
no una adaptación de QuestData ni una implementación. [DATA_SCHEMA.md](DATA_SCHEMA.md)
es el contrato estructural; [COMMANDS.md](COMMANDS.md) define operaciones e invariantes.
Nombres de pantalla por perfil, no nombres de clases obligatorios para el runtime.

## 1. Lenguaje y autoridad

| Concepto          | Define / autoridad                                                                            | Cardinalidad / identidad                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Espacio           | Nombre, perfil, capacidades, catálogos y actividades aisladas                                 | Un documento por espacio; ID estable y único entre espacios                                                |
| Actividad         | Qué quiero hacer/guardar; identidad y prioridad general                                       | 0..N por espacio, alta solo requiere título; IDs propios                                                   |
| Parte (contenido) | Fracción real de una actividad: campaña, expansión, módulo, entregable                        | 0..N por actividad; ámbito completo siempre válido sin crear un hijo                                       |
| Acceso            | Derecho o modalidad concreta de acceso a una actividad, edición/licencia y su disponibilidad  | 0..N por actividad; una licencia no se duplica por equipo/OS; dos licencias reales pueden compartir nombre |
| Plataforma        | Biblioteca, canal, formato, proveedor, origen (Steam, papel, Kindle, etc.)                    | Catálogo por espacio; acceso refiere 0..1                                                                  |
| Método de acceso  | Propiedad, alquiler, préstamo, suscripción, etc.                                              | Catálogo por espacio; acceso refiere 0..1                                                                  |
| Recurso           | Equipo, herramienta, medio, sitio físico/concreto utilizado; prioridad de uso propia          | Catálogo por espacio; mismos equipos tienen una identidad, no nombres de OS                                |
| Entorno           | OS, aplicación o contexto lógico de ejecución, cuando importa                                 | Catálogo por espacio; recurso declara entornos posibles, ejecución puede no usar ninguno                   |
| Contexto          | Selección de acceso, recurso y entorno (cada eje opcional)                                    | Pertenece a intención/ejecución; no es una entidad autónoma ni una licencia                                |
| Ejecución         | Una partida, lectura, cursado, iteración; autoridad de estado, contexto, progreso y resultado | 0..N por actividad; ámbito actividad o parte; ID estable en continuación                                   |
| Sesión real       | Uso que ocurrió (fecha, minutos conocidos, contexto histórico opcional)                       | 0..N por actividad; puede vincular ejecución de la misma actividad                                         |
| Agenda            | Intención de horario recurrente/excepciones, no hecho de uso                                  | 0..1 por ejecución, se proyecta si planificada/en curso                                                    |
| Entrada de Lista  | Intención futura, orden, prioridad de la actividad consultada y asignación                    | 0..1 por actividad; array en planificación; no guarda estado de ejecución                                  |
| Prioridad         | Orden semántico de atención de actividad o preferencia de uso de recurso                      | critical/high/normal/low; etiquetas de presentación editables; no otra prioridad de la copia               |

Una relación viva apunta a una entidad por ID. Nombres / alias ayudan a buscar,
no identifican ni prueban equivalencia. Todos los IDs durables de un espacio son
únicos transversalmente; una importación a otro espacio no crea relaciones cruzadas.
Los perfiles no añaden nuevas entidades de negocio. Los datos opcionales pueden
conservarse aunque se oculte una capacidad. Ver reglas de ausencia y snapshot abajo.

```mermaid
flowchart TD
    S[Espacio] --> A[Actividad]
    S --> CAT[Catálogos: plataforma, método, recurso, entorno, franja]
    S --> Q[Lista: intención y orden]
    Q --> A
    A --> P[Partes opcionales]
    A --> X[Accesos opcionales]
    A --> E[Ejecuciones]
    E --> AO[Agenda opcional]
    A --> SE[Sesiones reales]
    SE -.-> E
    X --> CAT
    E -. contexto .-> X
    E -. contexto .-> CAT
    E -. ámbito .-> P
    E -. consulta .-> V[En curso / historial / progreso]
    Q -. consulta .-> R[Recomendaciones]
    E -. uso real .-> R
```

No se guarda una tabla de misiones, contadores derivados, score, obligación de crear
un hijo, etiquetas redundantes en vínculos vivos, estado espejo de Lista ni orden
independiente en Biblioteca. Un snapshot histórico no es una relación mutable
duplicada: conserva cómo se conocía un hecho cuando ocurrió.

## 2. Perfiles y mínima captura

| Caso          | Alta                                                | Preparar / ejecutar                                                                   | No exigir                                                       |
| ------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Genérico      | «Ordenar archivos»                                  | Ejecución de la actividad sin contexto                                                | Plataforma, copia, recursos, partes, fecha de inicio de pasado  |
| Gaming        | Título de juego; opcional DLC, licencias Steam/Xbox | Un acceso Steam, recurso físico A, Bazzite o Windows; ejecución de campaña o todo     | Otra copia por OS, calendario, título de parte artificial       |
| Lectura       | Libro en papel                                      | Acceso físico opcional, lectura, avance páginas; Kindle opcional para edición digital | Un dispositivo inventado; todos los capítulos                   |
| Aprendizaje   | Curso o tema                                        | Módulos, sesión real, material en plataforma opcional; navegador/PC si aporta valor   | Cuenta, biblioteca de gaming ni franja obligatoria              |
| Proyectos     | Proyecto                                            | Entregables optativos, ejecución, medidas/checklist, herramienta si aplica            | Licencia, sistema operativo ni porcentaje forzado               |
| Personalizado | Nombre de espacio y actividad                       | Las mismas operaciones, capacidades/equivalentes configurados                         | Campos ocultos por mero vocabulario, lógica especial por perfil |

Nombre es el único dato requerido de usuario para crear actividad. El sistema genera
ID, prioridad normal y colecciones vacías; alta no mete en Lista automáticamente
(acción explícita de «agregar a lista» puede compartir transacción).
Preset y configuración pueden sugerir datos, nunca fabricar historiales.

Capacidades opcionales del espacio: parts, accesses, resources, environments, planning,
agenda, sessions, progress, goals, customFields. El núcleo biblioteca, ejecución,
historial, etiquetas, privacidad, espacios y respaldo está siempre disponible.
Dependencias de **presentación**: environments requiere resources visible por defecto;
agenda requiere planning visible. Ocultar una capacidad conserva datos, advierte que hay
datos de esa capacidad y mantiene acceso a editarlos/rehabilitarla; no modifica reglas.
Entorno puede registrarse aun sin un recurso concreto (p. ej. navegador no identificado);
no exigirlo en un perfil solo por tenerlo habilitado. B2 define flujos de configuración.

### Presets iniciales propuestos (no restricciones por perfil)

| Perfil        | Capacidades sugeridas al crear                               | Activación posterior                 |
| ------------- | ------------------------------------------------------------ | ------------------------------------ |
| Genérico      | Ninguna; alta mínima y ejecuciones                           | Planning y otras a elección          |
| Gaming        | Parts, accesses, resources, environments, planning, progress | Agenda, sessions, goals, campos      |
| Lectura       | Accesses, progress, planning                                 | Parts, recursos, agenda, sesiones    |
| Aprendizaje   | Parts, progress, sessions, goals                             | Accesses, planning, agenda, recursos |
| Proyectos     | Parts, progress, goals, planning                             | Recursos, sesiones, campos y otras   |
| Personalizado | Seleccionar capacidades, sin obligación de habilitar ninguna | Todas                                |

Solo son sugerencias de configuración inicial; B2 define lenguaje y exposición,
sin restricciones de schema ni ocultaciones destructivas.

## 3. Disponibilidad, intención y ejecución

### Disponibilidad (no es éxito o progreso)

- Actividad: gate global `unrestricted` (sin barrera registrada, valor inicial), `blocked`
  o `unknown`. Fecha `availableFrom` independiente: antes de esa fecha no elegible.
  Unrestricted no afirma poseer una licencia o conocer compatibilidad. La fecha de
  lanzamiento/bloqueo y el estado del acceso no se sobrescriben al terminar una partida.
- Acceso: availability `available` (confirmado disponible para la persona), `wanted`,
  `unavailable` o `unknown`; retiro independiente. No inferir posesión a partir de Steam.
- Restricciones globales: dependencias de actividades (DAG, satisfechas por una terminación
  acreditada de la otra actividad, incluso histórica sin ejecución), archivo y gate.
  No inventar estados de bloqueo persistidos: se calculan motivos. Si no se registró acceso
  ni contexto, la actividad unrestricted puede recomendarse como «sin contexto registrado»
  (no afirma disponibilidad de un dispositivo/licencia); en actividad con accesos conocidos,
  recomendar combinación solo si acceso disponible y compatibilidad confirmada, o mostrar
  acción «revisar contexto» en vez de un candidato supuestamente ejecutable. Los perfiles no
  convierten ausencia de información en bloqueo obligatorio. Una barrera explícita bloquea iniciar y recomendar; planificar puede dejar una
  restricción pendiente visible. No bloquea registrar algo realmente ocurrido.
- Retirar un catálogo impide nuevas selecciones/rotación, pero conserva el hecho histórico
  y el vínculo abierto que debe resolverse para reanudar. Archivo oculta/excluye la
  actividad hasta restablecerla; confirmar si hay ejecuciones abiertas, no abandonarlas.

### Intención futura y orden

`planning.queue` contiene una sola entrada por actividad, orden de array es posición
manual (1..N). Intent: next (quiero hacer), repeat (quiero repetir), later (aplazado),
wishlist (deseo obtener) o undecided (aún no decidido). Sin entrada = no está en plan.
«En curso», «bloqueada», «terminada», «pausada» son indicadores derivados, no valores
de intent. La entrada de intención puede permanecer mientras hay ejecución abierta;
recomendación para iniciar nueva excluye actividad con ejecución activa/planificada;
pausadas se ofrecen en Continuar, no como nueva partida automática. Inicio/Plan derivan
tareas de ejecución separadas de recomendaciones futuras. Una nueva paralela por intención
explícita es válida; no reusar otra ejecución por coincidencia de título.

Preferencia de repetición futura `activity.repeatPreference`: repeat/later/stop/ask,
por defecto ask. Al acreditar por primera vez o nuevamente una terminación completa se
propone continuar/repetir/retirar de Lista según esa intención; el comando de cierre
solicita/aplica la disposición explícita, no cambia otras posiciones. Cerrar una parte
no termina la actividad ni retira su intención por defecto.

- Pin `pinned: true` protege el puesto manual presente frente a reordenaciones.
  No persistir pinnedPosition o position además del array. El movimiento individual,
  arrastre o lote asigna posiciones libres y conserva puestos fijados; si no hay
  puesto disponible, mostrar motivo. Agregar al final no mueve existentes;
  eliminar/sacar de Lista compacta y actualiza posiciones visibles incluidas fijas
  (mostrar preview al afectar un pin). No crear huecos eternos, no desplazar un pin
  por ordenar alfabéticamente. Liberar pin es acción explícita separada de asignación.
- `assignment` optional {mode:auto|fixed, context}; auto sin selección deja ranking
  elegir; auto con IDs solo orienta; fixed requiere al menos un ID concreto y restringe
  únicamente ejes explícitos (incluido null no aplicable). Nunca se transfiere un
  recorrido histórico ni prioridad al guardar una preferencia de futuro; una asignación
  fija incompatible/retirada se conserva como decisión pendiente de reparar, no se
  sustituye a escondidas.
- Reordenar/revisar filtros/sort de Biblioteca es lectura; selección por filtro significa
  todos los resultados que el usuario confirmó, no solo página. Proyectos/lectura
  pueden usar Lista sin seguimiento de recursos: candidato sin recurso no participa
  deuda física. B5 define fórmula, pesos, diversidad, pruebas de score y desempates.
  Preferencia baja reduce influencia pero no desactiva el recurso; retirada sí.

### Ejecución y crédito de terminación

Estados: planned (intención sin uso), active, paused (hecho iniciado y suspendido),
closed (resultado requerido). El antiguo deferred no es otra vida de ejecución:
si se inició, pausa + intención later; si no se inició, plan diferido/fecha o
intención later sin falsificar uso. Un mismo ámbito puede tener varios intentos por
intención expresa; no se genera otro al continuar. El ordinal visual se deriva de
orden estable de alta de ejecuciones en la actividad, no es ID ni contador de
terminaciones. Se permite conservar un ordinal histórico si es un dato visible
conocido de origen (campo `label` o nota acordada en conversión); no renumerar pasado
para aparentar cronología. Agendas planned/active, paused/closed no producen citas.

| Intención                        | Precondición                                                                                           | Hechos al guardar                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Planificar                       | Ámbito válido y contexto opcional; puede dejar intención futura con restricciones pendientes visibles  | planned, agenda si se desea; no snapshot de uso, no comienzo/terminación inventado               |
| Empezar                          | Desde planned o nueva; resolver gate y compatibilidad conocida/selección válida                        | active, fecha local del comienzo real, snapshot; no nueva partida si comienza plan existente     |
| Pausar                           | active                                                                                                 | paused, conserva ID y progreso, agenda inactiva; no crédito                                      |
| Aplazar                          | Intención futura explícita, si actual active puede pausar con confirmación                             | Later/fecha de entrada o plan; no fin de partida ni nuevo hecho de uso                           |
| Continuar                        | paused (o planned para empezar), contexto vigente válido; si cambia acceso, confirmar continuidad real | active mismo ID; al cambiar contexto archiva segmento anterior y captura nuevo                   |
| Corregir                         | Información era errónea, usuario elige corrección                                                      | Rectifica referencia/snapshot del hecho señalado, sin crear segmento ni uso nuevo                |
| Terminar / completar / abandonar | active/paused, o registrar resultado histórico                                                         | closed, outcome finished/completed/abandoned, credit y fecha si conocida, snapshot congelado     |
| Registrar pasado                 | Usuario conoce resultado o hecho parcial, no requiere preparación actual                               | closed y fechas opcionales; no agenda activa, no inventar contexto, no alterar cola sin elección |
| Repetir                          | Nueva ejecución explícita para ámbito completo o parte                                                 | Nuevo ID; anterior cerrada intacta                                                               |

`scope.kind`: activity o part (partId de la misma actividad; histórica cerrada puede
conservar ID ya eliminado y su snapshot de parte). Scope no cambia en ejecución usada
salvo corrección deliberada; completar otra parte crea otra ejecución. Resultado
`outcome` finished/completed/abandoned informa cómo acabó (terminar vs completar),
`credit` activity/part/none informa qué terminación está acreditada, una sola autoridad.
Abandoned solo none; part solo en ámbito part; en un resultado de parte credit activity
significa esa parte también se completó y el usuario declaró la terminación global.
Successful none es hecho sin crédito explícito cuando no se conoce/corresponde;
terminación whole se acredita con activity, no por inferencia de todos los DLC.

Total actividad = `historicalFacts.untrackedCompletions` (hechos conocidos sin ejecución
individual) + ejecuciones closed con credit activity. Repeticiones = max(total - 1, 0).
Total parte = sus propios historicalFacts.untrackedCompletions + cierres de su scope
con credit part o activity. Una terminación histórica de parte no acredita por sí sola
una terminación global. No duplicar el crédito de un cierre ya representado.
No se crea una partida por un contador histórico, ni se infiere éxito global a partir
de status/porcentaje o de terminar varias partes. Historial se deriva de ejecuciones,
sesiones y hechos históricos explícitos. Si edición de resultado cambia el crédito,
se recalcula total, se informa efecto en dependencias y no se duplican contadores.

## 4. Contexto: declaraciones y hechos

`Context` contiene `accessId`, `resourceId`, `environmentId`, cada eje ID, null explícito
(no aplica) u omitido (desconocido/no registrado). Nunca cadena vacía/ID inventado para
no aplica. Plataforma y método se consultan desde acceso, no se duplican como IDs de
contexto. Scope separado. Compatibilidad describe futuro, no afirma que un uso pasado
fue compatible. Contexto parcial histórico es válido. Una selección sin acceso puede
referir recurso y/o entorno (ej. proyecto) o ninguno.

Ejecución planned tiene contexto propuesto y no registra uso. Active/paused/closed
tienen contexto actual/último registrado (puede ser {}), snapshot con título de actividad
y parte si aplica, nombres de acceso/plataforma/método/recurso/entorno si conocidos;
capturarlos al primer uso y en cada cambio real, no reconstruirlos después de renombrar.
Fecha startedOn real cuando se conoce; contextSince indica comienzo del segmento actual,
no asumir si no hay dato. `previousContexts` guarda anteriores en orden real de
ocurrencia, snapshot y fechas conocidas. Capturar cambio de ejecución en mismo día
sin inventar hora; array ordena segmentos. Reanudar mismo contexto no crea otro segmento;
sesión real puede registrar uso. planned sin snapshot y closed conserva última agenda
como dato no activo (labels de franjas congeladas si conocidas). Corrección explícita
de snapshot se registra como corrección (no agrega uso, fecha ni crédito).

Una sesión real pertenece a actividad, puede referir executionId (mismo propietario)
y registrar fecha/minutos si conocidos. Contexto de sesión es un hecho propio con snapshot
si se especifica; nunca imputar recurso desde el **contexto actual** de un recorrido que
pudo cambiar, ni minutos estimados del calendario. Registro de sesión sin fecha/minutos
con nota real es posible; no cuenta deuda de fecha ni suma duración ausente. Sesión sin
contexto no atribuye uso físico. Para rotación usar hechos fechados de sesiones y
contextos de ejecución usados, no planificación; deduplicar por recurso/día cuando
corresponda (regla de métrica exacta en B5). `historicalFacts.lastUseOn` no vinculado
puede reflejar fecha conocida sin atribuir recurso ni ejecución.

Progreso específico de ejecución: checkpoint y medida opcional (número y unidad,
valor/objetivo; no inferir porcentajes de fechas/estados). Actividad tiene checkpoint
general y medida propia opcionales solo cuando describen agregado o información no
atribuida a ejecución (etiquetar distinto; no copiar medida de una ejecución); objetivos
y campos tipados opcionales; notas y fechas históricas conocidas se preservan.

## 5. Compatibilidad: regla general + excepción

Un recurso declara `environmentIds`:

- omitido: no se conoce el inventario de entornos. No inferir que sirve cualquier OS.
- []: explícitamente no utiliza un entorno separado en este modelo (consola nativa,
  papel), candidato environmentId:null.
- [IDs]: entornos disponibles en este equipo. Seleccionar entorno conocido; null no
  es un modo de evadir el inventario. Si no se sabe cuál se usó, omitir en hechos, no
  elegir arbitrariamente. No crear relación automáticamente por inferencia de marca.

Compatibilidad se aplica **a una combinación futura** de un acceso con recurso/entorno
resueltos (cada uno ID o null explícito). Política de plataforma `compatibility`:
default allow/deny/unknown + reglas selectivas opcionales. Ausente equivale unknown,
no equivale a permitir todo. Acceso tiene política opcional con default inherit o
allow/deny/unknown y reglas. Una regla `match` tiene al menos un eje (resourceId o
environmentId); ausente en match significa comodín; null coincide solo con null.
Ej. Steam en cualquier recurso con Windows; excepción en un equipo/entorno de un juego.
Una regla sin ejes es default; misma combinación match no se duplica. No generar
producto cartesiano persistido; calcular las combinaciones compatibles al consultar.
Una plataforma sin inventario de equipo puede habilitar combinación null/null para
lectura digital/papel explícitamente, o no declarar política.

### Resolución (política de contexto, no ranking)

1. Comprobar referencias, recurso/entorno/plataforma/método/ acceso no retirados, acceso
   disponible, gate/fecha/dependencias (estos últimos en elegibilidad). Un entorno declarado
   incompatible con el recurso no se puede permitir mediante excepción de juego.
   Inventario de entorno desconocido con un contexto explícito no es autorización; resolver
   alta/vínculo contextual. Ausencia de eje se mantiene desconocida; no hacer match de null
   sin elección.
2. Si se usa acceso, determinar reglas que coinciden con la combinación. Primero
   reglas de ese acceso; si no hay match, su default explícito no-inherit; si no,
   reglas de plataforma; luego su default. Si no plataforma ni política, unknown.
   Dentro de cada nivel, mayor especificidad (dos ejes > uno); empate con resultados
   contradictorios prioriza deny (explicar y ofrecer excepción más específica).
   Una regla de acceso puede cambiar restricción declarada de plataforma pero nunca
   disponibilidad de recurso/entorno real. Preview debe explicitar ampliación.
3. Con acceso declarado y ambos ejes explícitamente null, si ni acceso ni plataforma
   declaran política alguna, notApplicable: no obligar a una regla para libro físico o
   acceso digital que no controla equipo. Si hay una política explícita se evalúa (incluido
   default unknown). Sin acceso declarado, solo restricciones de recurso/entorno seleccionado; no hay
   política de biblioteca inventada. Contexto vacío válido para actividad sin
   accesos; acceso conocido con ejes omitidos sigue «por definir» si requiere
   compatibilidad. Registrar pasado no se bloquea por compatibilidad actual.
4. Resultado para futuro: allow (permitido confirmado), deny (bloqueo con razón),
   unknown (revisar vínculo / confirmar excepción / seleccionar otro contexto),
   notApplicable (sin esa dimensión cuando no hay acceso o ejes explícitamente nulos
   y no existe política necesaria). notApplicable **no** omite una política explícita de un acceso
   declarado; para éste null/null también se evalúa. Una asignación fija puede quedar
   no disponible y mostrar motivo; no se recomienda combinación desconocida como
   confirmada. Activar con un contexto conocido y compatibilidad unknown exige resolverlo
   (o registrar claramente sin seleccionar contexto). No obliga a llenar ejes que no aplican.

Ejemplo ficticio: dos equipos físicos con dos entornos. Steam default unknown,
allow environment Windows y Bazzite; Xbox App allow solo Windows, default deny.
Acceso del título A tiene excepción deny en Bazzite: puede usar Steam en Windows
sin inventar otra licencia; título B hereda regla. Para añadir un tercer equipo,
registrar equipo y entornos (y reglas cuando proceda), no editar 85 accesos.
Nintendo físico sin entorno = equipo catalogado environmentIds []; regla de plataforma
allow resource específico + environment null. Libro papel con acceso sin equipo/entorno
= allow null/null. Curso sin plataforma ni recurso = sin política y contexto vacío.

No guardar lista de dispositivos en acceso como segunda autoridad. Las excepciones
de migración de vínculos explícitos de v5 se conservan con default deny y reglas allow
específicas hasta confirmar una generalización segura. No generar compatibilidad de
Windows/Xbox App en Bazzite por asociación histórica sin confirmar.

## 6. Ciclo de vida de catálogos e identidad

Separar cuatro acciones; todos los comandos hacen preview, lista de afectados por tipo,
validan antes/después y guardan juntos con recuperación/Deshacer. ID nunca se recicla.

| Operación | Relaciones vivas/futuras                                                                                                                                                                             | Hechos históricos                                                                                                                                                                                 |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Renombrar | Mismo ID, alias opcional; actualización de nombres consultados                                                                                                                                       | Snapshots no se reescriben ni cambian uso                                                                                                                                                         |
| Fusionar  | Identidad duplicada **real** (confirmada). Elegir destino, reconciliar metadata, sustituir IDs, deduplicar coincidencias, resolver reglas contradictorias, preferencias, filtros, templates y ámbito | Reapuntar identidad si efectivamente es la misma (deuda combinada por ID); conservar nombres/OS y hechos de cada segmento; no fusionar partidas ni accesos con progreso distinto por coincidencia |
| Reasignar | Mover referencias futuras seleccionadas (preferencias, reglas vinculadas, configuración compatible), explicar lo que no se puede transferir                                                          | No cambiar identidad pasada, fechas, conteos ni claims de cross-save. Activa/pausada se gestiona por decisión específica de continuidad/corrección, no como reasignación indiscriminada           |
| Retirar   | No nuevos usos ni sugerencias; antigua asignación fija queda pendiente; si hay abiertas mostrar aviso y ofrecer pausar/transferir, no cerrar automáticamente                                         | ID y hechos siguen; no se borra por historia                                                                                                                                                      |
| Eliminar  | Solo si no quedan refs estructurales vivas, o resolver en la transacción; evitar si equivaldría a pérdida sin autorización                                                                           | Cerradas/segmentos/sesiones guardan ID histórico opcional y snapshot aun si no se encuentra en catálogo; historia sola no bloquea                                                                 |

Fusión/reasignación aplica a recursos, entornos, plataformas, métodos de acceso,
franjas y, dentro del propietario, partes/accesos que realmente representan lo mismo.
Si conflicto | progreso | propiedad | cronología diferente: preview y decisión humana;
no deducir equivalencia por nombre/portada. Ambiente de un equipo y licencia son
relaciones distintas; retirar equipo no retira licencia ni entorno global empleado en
otros. Al borrar franja, agenda abierta debe resolverse; agenda cerrada snapshot.
Excluir del futuro no implica borrar historia. Eliminación de actividad con hechos
es operación destructiva explícita con respaldo y alcance; archivar es preferible.
Transacciones e inventario de referencias en COMMANDS.

## 7. Agenda, privacidad y extensiones

Franjas son catálogo por ID, no posiciones fijas de nombres. Perfil de franjas
opcional solo propone conjunto al configurar; agenda pertenece a ejecución, reglas
weekday ISO 1..7 y slotId, duración estimada min/max opcional, excepciones por día/franja
add/skip. Plan sin horario visible. Dos reglas colisionan por día/franja de ejecuciones
proyectadas; comandos dan preview y piden reemplazar/later o cambiar franja; no mutar
agenda al navegar. Una franja sin horas no genera horas en ICS (si se conserva).
Closed conserva agenda histórica; su calendario no se proyecta. Paused conserva
agenda dormida; reanudar vuelve a validar conflictos.

Privacidad pertenece exclusivamente a actividad; lista/ejecuciones/sesiones/bitácora
derivan ocultación, sin duplicar bandera. Respaldo completo contiene todo y advierte;
vistas/export seleccionados y sugerencias respetan filtros/permisos de presentación
del usuario (no auth). No relaciones entre espacios; crear espacio limpia catálogos
y datos; copiar catálogo/plantilla y duplicación explícitos asignan identidades
coherentes y excluyen historia salvo elección de duplicar todo.

Modelar datos de sesiones, metas y campos tipados, medidas, filtros guardados, perfiles
de franjas, temas y plantillas que corresponden a hechos/preferencias; no convertir cada
antiguo ajuste de pantalla en entidad ni bloquear alta con capacidades opcionales.
B2 confirma cuáles extensiones merecen primera UI; contrato conserva hechos sin
requiere su presentación inmediata y B6 coteja todos los datos.
