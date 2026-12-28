# Inventario funcional y no regresión

## Alcance

Backlog Quest administra localmente actividades, modalidades, recorridos, misiones, lista,
calendario y recursos. No usa backend, cuentas ni nube. Los textos visibles nunca son
identificadores funcionales.

## Modelo neutral y compatibilidad actual

> Las invariantes y formatos de esta especificación corresponden a la versión actual. La
> [ADR 0004](adr/0004-evolucion-sin-compatibilidad-retroactiva.md) permite revisar el modelo y
> reemplazar contratos; la no regresión se evalúa por capacidades e información que importan,
> no por reproducir cada detalle de la implementación previa.

El lenguaje canónico es Actividad, Modalidad, Recorrido, Contenido, Recurso y Canal. Las claves
históricas del formato actual, como `games`, `copies` y `playthroughs`, se conservan exclusivamente como
formato vigente; la normalización las adapta al modelo neutral. No es necesario conservar
estas claves ni la normalización de legado en un formato nuevo.

El perfil de vocabulario es una preferencia global de presentación. Cambiarlo adapta todas las
vistas al mismo tipo de actividad y no modifica el tipo, las relaciones ni el historial de cada
registro. El perfil Personalizado permite combinar términos, pero sigue siendo una sola
configuración global.

## Vistas

1. Inicio: métricas, misiones activas, próximas actividades, balance de recursos y actividad.
2. Lista: catálogo completo, filtros, posiciones, estados, dependencias y activación.
3. Colección: búsqueda por relaciones, filtros, privacidad, creación y edición.
4. Plan: calendario generado desde reglas y preferencias, más un acceso plegable permanente a misiones activas para editar su agenda aunque no tengan días programados.
5. Historial: recorridos de todas las actividades.
6. Recursos: catálogo con IDs estables e integridad referencial.
7. Configuración: vocabulario, franjas, lista, calendario, interfaz, canales, formas de acceso,
   temas, ejemplos y portabilidad.

La vista activa se conserva en `preferences.activeView`.

## Editor de actividad

El editor contiene General, Modalidades y Recorridos; el perfil activo puede presentar esos
términos como Copias y Partidas u otros equivalentes. General también administra el catálogo de
contenidos, la fecha de disponibilidad y las dependencias que pueden bloquear la actividad en la
lista. Una actividad nueva recibe un ID único y una entrada al final de la lista. Puede existir sin
modalidades ni contenidos, pero no puede activarse como misión hasta tener ambos.

Los contenidos no ocupan una pestaña independiente: se agregan, renombran, clasifican, reordenan y
eliminan desde General. Misiones y recorridos solo seleccionan contenidos existentes mediante un
ID estable; no crean términos libres.

Una modalidad conserva canal, forma de acceso, recursos, estado, prioridad, sesión ideal,
compatibilidad entre modalidades y notas. La lista muestra un resumen y abre el formulario completo
solo al editar. Puede eliminarse aunque una misión o recorrido la utilice; ambos se conservan sin la
referencia.

La actividad no usa un porcentaje global de progreso. El avance se expresa mediante el estado de
cada recorrido; el punto actual, las terminaciones y las repeticiones se conservan como información
histórica agregada.

El canal de una modalidad procede de un catálogo con IDs estables. La forma de acceso nunca forma
parte del nombre funcional del canal.

Agregado rápido muestra todas las combinaciones canal/forma de acceso conocidas, con la más reciente
primero. Elegir una crea un formulario de modalidad prellenado sin seleccionar recursos.

Un recorrido conserva contenido, modalidad, recurso, estado, fechas y notas. Solo puede crearse
cuando la actividad tiene al menos una modalidad y un contenido; comienza vinculado a ambos. Puede
eliminarse aunque una misión lo referencie; la misión se conserva y queda marcada como pendiente de
vincular a un nuevo recorrido.

Las cards de modalidad, contenido y recorrido muestran únicamente Editar mientras están en lectura.
Al editar muestran Eliminar, Cerrar sin guardar y Guardar y cerrar; la eliminación continúa
requiriendo confirmación. Contenidos y Lista comparten controles compactos Subir/Bajar sin compartir
reglas de dominio.

## Misiones

Activar una misión vincula juego, contenido, copia, dispositivo y partida; actualiza lista/copia/contenido y crea una regla cuando existen sesiones. Cada sesión combina un día y una franja. Una misión puede usar distintas franjas durante la semana o varias el mismo día.

Dos misiones solo entran en conflicto cuando una sesión coincide tanto en día como en franja. El reemplazo nunca es silencioso: requiere confirmación y aplaza las misiones conflictivas.

Terminar cierra misión y partida, elimina calendario, actualiza progreso y contenido, registra
actividad y ajusta únicamente la entrada terminada según la intención de repetición. La rotación
sugerida se recalcula al renderizar y nunca provoca un reordenamiento persistido adicional.

Pausar, aplazar, enviar al final y abandonar conservan historial, liberan la franja y eliminan programación futura. Las acciones importantes admiten restaurar el snapshot previo mediante Deshacer.

Las cards de misión mantienen visibles Terminar, Aplazar y Editar misión. Pausar, Enviar al final,
Editar actividad y Abandonar viven en el menú contextual; la edición de misión no se duplica dentro
de ese menú y Abandonar conserva tratamiento destructivo.

La prioridad general de la actividad se puede cambiar directamente desde su card de misión. El
selector conserva la descripción del catálogo y no interfiere con edición, cierre, aplazamiento ni
las demás acciones de la misión.

## Lista y calendario

Cada juego aparece una sola vez en la lista, con posiciones continuas. Los estados válidos son `active`, `queued`, `paused`, `deferred`, `replay`, `replay-later`, `archived`, `low-interest`, `blocked` y `wishlist`.

La Lista separa dos conceptos. **Orden manual** muestra `QueueItem.position`, respeta pins y conserva
los controles de movimiento y las transiciones existentes. **Rotación sugerida** es un ranking
calculado en tiempo real que también alimenta Camino sugerido en Inicio. Construir la sugerencia es
una operación de solo lectura: no modifica posiciones, pins, estados ni ningún otro dato y no
persiste scores, deuda o planes en el JSON.

Cada fila del orden manual permite cambiar `Activity.priority` con las opciones del catálogo sin
abrir General. El número del puesto en cada tarjeta abre el control para fijar o liberar esa posición.
Al fijarla, el propio número muestra «FIJO · n», sin otro distintivo junto a la prioridad.
La acción conserva el puesto actual, registra la decisión en la bitácora y admite Deshacer.
Mientras está fijado, no se puede mover ni individualmente ni por grupos. Al liberarlo,
los controles de movimiento vuelven a estar disponibles. El pin y la prioridad son independientes. Cambiar la prioridad
persiste mediante el sistema de comandos, admite Deshacer y provoca el recálculo natural de la
rotación sin modificar su fórmula.

**Organizar**, disponible en ambas vistas de Lista, permite revisar todos los resultados por
posición manual, nombre, prioridad o dispositivo asignado, filtrar por dispositivo o por
rotación automática, y aplicar movimientos, prioridades o asignaciones a una selección.
Los órdenes de revisión no cambian las posiciones persistidas. Los cambios por grupos
abarcan la selección de resultados filtrados, no solo la página visible. Los movimientos
excluyen posiciones fijas y misiones activas. Para asignar un dispositivo a un grupo, todas
las actividades seleccionadas deben admitirlo mediante sus vínculos existentes (o no tener
copias); se puede reducir explícitamente la selección a las compatibles.

Cada tarjeta de Lista permite editar la asignación para una futura partida, sin transferir
las partidas existentes. Puede elegirse un dispositivo activo, una copia particular cuando
corresponda, o rotación automática. Si la copia no está vinculada, el alta del vínculo
requiere confirmación individual y compatibilidad de canal. Los cambios se guardan con
Deshacer y no modifican la prioridad ni la posición.

Cada recomendación conserva **Activar** como acción principal y permite mover la actividad a mitad,
a dos tercios o al final del orden manual sin activar una misión. La acción solo cambia
`QueueItem.position`, nunca mueve hacia arriba y queda bloqueada para elementos fijados. El cambio
participa en el historial de actividad y en Deshacer como los demás movimientos manuales.

Solo los estados `queued` y `replay` son elegibles. Se excluyen los demás estados, en particular
`paused` y `deferred`, porque expresan decisiones manuales. Disponibilidad y dependencias son
restricciones duras: una fecha futura o una dependencia sin terminar impide recomendar. Una fecha
igual al día de referencia ya está disponible. Se consideran las modalidades no retiradas,
sus canales activos y sus recursos vinculados, activos y compatibles. Una preferencia automática de recurso desactivado no excluye una actividad si existe otra combinación válida. Una asignación fija inactiva o incompatible no genera una recomendación hasta corregirse. Sin recursos vinculados
se puede sugerir una modalidad sin asignar un recurso; nunca se inventa un vínculo. Los filtros
de canal y recurso también restringen la combinación recomendada.

La puntuación combina prioridad de la actividad, influencia decreciente de la posición manual,
deuda de rotación derivada del historial, prioridad del recurso y una penalización moderada cuando
ese recurso ya tiene una misión activa. Cada contexto de recorrido aporta el último dato fechado
conocido: inicio, cambio real de contexto o cierre. Las planificaciones sin uso y las fechas
futuras no contabilizan; los registros del mismo recurso y día se deduplican. Las sesiones sin
relación explícita a un recurso no se atribuyen por inferencia. La deuda suma hasta 24 puntos
por antigüedad (30 días) y hasta 20 por usos posteriores de otros recursos (4 por cada recurso/día).
Sin historial, se parte de 22 puntos más los usos de otros recursos, hasta 42. La preferencia automática
de copia y recurso de Lista desempata combinaciones de la misma actividad. Una asignación fija
restringe la rotación al dispositivo elegido y, si se eligió, a su copia.
Cambiar una sugerencia no reescribe la preferencia.

Próximos y la lista sugerida contienen el mismo control de prioridad editable que Misiones y
el orden manual. El ranking se recalcula al guardar; la posición manual no cambia. La tarjeta
muestra recurso propuesto, copia cuando hay varias y fecha del último uso registrado o ausencia
de historial. Activar abre el editor con dicha combinación seleccionada, sin iniciar ni transferir
un recorrido automáticamente. Las elecciones de la sugerencia se pueden cambiar antes de guardar.

La ventana se construye mediante selección sucesiva. Si existe una alternativa elegible, cada
recomendación anterior del mismo recurso en la ventana resta 18 puntos, y una tercera consecutiva
resta otros 18; se multiplican por el peso de diversidad. Se favorece repartir toda la ventana,
no solo romper rachas. La prioridad puede justificar repeticiones; sin alternativas no se penaliza.
No existen cuotas ni nombres de recursos codificados en el algoritmo.

Un pin futuro sigue excluido hasta `availableFrom`. Cuando está disponible recibe influencia fuerte
en la sugerencia, sin cambiar `pinnedPosition` ni garantizar una prohibición absoluta sobre otros
candidatos. El mismo `QuestData` y la misma fecha de referencia producen el mismo `RotationPlan`.

El calendario se deriva de `scheduleRules`, sus `sessions`, `scheduleOverrides`, `scheduleWeeks` y `weekStartsOn`; no se codifican títulos o fechas manuales. Una misión sin sesiones permanece activa y accesible desde Plan, pero no genera bloques de calendario.

La edición agrupa las sesiones por franja. Cada franja aparece una sola vez y conserva siete activadores `L M X J V S D`; activar un día crea su sesión y desactivarlo la elimina. Se pueden agregar hasta las cuatro franjas disponibles y una franja ya agregada queda deshabilitada en las demás agrupaciones. Una agrupación sin días es temporal y no se persiste hasta activar al menos uno.

## Dispositivos

Cada tarjeta permite cambiar directamente la prioridad de uso del dispositivo, con el
mismo selector de prioridad que Lista y Misiones. El cambio actualiza exclusivamente
el recurso y admite Deshacer; no cambia las prioridades de las actividades, sus
asignaciones, posiciones, compatibilidades ni recorridos. En la rotación, S, Alta,
Media y Baja aportan 8, 6, 3 y 0 puntos respectivamente antes de aplicar el peso
configurado. Baja reduce el aporte pero no excluye al dispositivo ni elimina su
deuda de rotación. No se modifica el esquema.

Las relaciones usan IDs (`deviceIds`, `deviceId`, `activeDeviceId`, `preferredDeviceId`). Los nombres son presentación y compatibilidad. Renombrar no rompe referencias; eliminar se bloquea mientras existan usos.

La administración del catálogo vive en esta vista, no en Configuración. Cada recurso conserva
nombre, tipo, disponibilidad, prioridad y notas. La lista conserva el resumen de actividades y
misiones; seleccionar una tarjeta o su acción Editar abre un formulario individual. Agregar un
recurso abre el mismo formulario con un ID nuevo y estable. En Balance, una misión activa muestra
su actividad; sin misión se muestran las notas o el fallback `Sin misión activa`.

## Configuración

El vocabulario se controla mediante los perfiles Genérico, Videojuegos, Lectura, Aprendizaje,
Proyectos y Personalizado. El editor personalizado explica la función de cada término; todo campo
vacío usa el término genérico correspondiente. Esto incluye los estados de actividad y recorrido:
por ejemplo, `En curso`/`Repitiendo` se presentan como `Jugando`/`Rejugando`,
`Leyendo`/`Releyendo`, `Cursando`/`Repasando` o `En ejecución`/`Iterando` según el perfil. Los
perfiles solamente cambian la presentación.

Apariencia permite editar por separado el fondo exterior, el contenedor principal y la barra
lateral, además de los colores de paneles, texto, bordes y estados.

Todas las preferencias deben tener un efecto observable: perfiles de franjas, tamaño de Inicio, posición al aplazar, semanas, inicio de semana, vista compacta, tooltips, privacidad, confirmaciones, presentación de propiedades, temas e importación/exportación.

La vista compacta reduce relleno y separación vertical en tarjetas de Inicio y Biblioteca, bloques de misión y filas de Lista. No debe ocultar contenido, cambiar relaciones ni alterar el orden de los datos.

Cada término de propiedad puede ocultarse en las etiquetas rápidas o presentarse con un texto configurable de hasta 24 caracteres. La regla solo afecta la presentación; el valor funcional del catálogo no cambia.

Las formas de acceso se pueden agregar, renombrar y eliminar. Al eliminar una opción, las
modalidades existentes conservan su texto histórico, pero los presets asociados dejan de aparecer
en el agregado rápido y la opción no puede asignarse a nuevas modalidades. Si no queda ninguna
opción, los formularios usan `Por definir`.

Las secciones de formas de acceso y canales reutilizan el módulo visual de catálogo editable. Cada
una conserva su política de referencias: las formas de acceso permiten eliminación histórica,
mientras que un canal referenciado debe fusionarse antes de eliminarse.

Las plataformas pueden agregarse, renombrarse, desactivarse y eliminarse cuando no tienen referencias. Guardar dos con el mismo nombre las fusiona y reasigna copias y presets al ID conservado.

Datos de ejemplo ofrece seis respaldos segmentados con al menos 15 actividades cada uno. Probar un
ejemplo inicia una sesión temporal: el primer estado real queda respaldado y no se sustituye al
cambiar entre ejemplos. La sesión sobrevive a una recarga. Restaurar recupera exactamente ese
estado; conservar la demostración elimina el respaldo sólo mediante confirmación explícita.

## Biblioteca y Lista

Biblioteca y Lista representan órdenes distintos. Lista conserva exclusivamente el orden planeado de juego; Biblioteca ofrece orden por pendientes, alfabético, prioridad o actividad reciente sin escribir posiciones en Lista. El orden predeterminado deja contenidos terminados, completados o abandonados al final y ordena cada grupo alfabéticamente.

Biblioteca permite cambiar `Activity.priority` desde el encabezado de cada card usando
`catalogs.priorities`. El encabezado aloja estado y prioridad, el contenido abre General y el pie
conserva Activar misión; ninguno de esos controles queda anidado dentro de otro. La misma edición
inline aparece en las cards de misión y en el orden manual. Las prioridades de modalidades y
recursos continúan siendo conceptos distintos y no cambian mediante este control.

## Misiones, copias y partidas

Una misión puede permanecer sin contenido, copia o partida vinculada después de eliminar una relación. Esas condiciones deben mostrarse como alertas diferenciadas en Inicio y Plan, y como indicadores compactos en otros resúmenes activos. Las misiones terminadas o abandonadas no requieren esa alerta.

Las alertas `Sin copia` y `Sin partida` son acciones de resolución. Abren directamente un formulario nuevo en la sección correspondiente y vinculan el registro a la misión al guardarlo. `Sin contenido` abre General para administrar el catálogo. `Sin partida` permanece deshabilitada cuando el juego todavía no tiene copia o contenido.

Eliminar una copia desacopla las misiones, partidas y preferencia de Lista relacionadas. La partida conserva sus descripciones históricas de plataforma y dispositivo. Eliminar una partida desacopla las misiones relacionadas, elimina su fila del historial editable y conserva la bitácora textual existente. Editar y guardar una misión sin partida crea una nueva; cerrar esa misión también debe crearla y vincularla, incluso cuando no exista una copia.

El control **Editar misión** permite seleccionar otro contenido existente, cambiar copia, dispositivo y agenda sin abandonar el objetivo. Desde el mismo formulario se puede abrir la administración de contenidos del juego.

## Lenguaje del dominio: Contenido

**Contenido** es una parte identificable del catálogo de un juego, por ejemplo una campaña, expansión, DLC, rejugada u objetivo personalizado. El juego es su propietario y conserva el orden del catálogo. Misión y Partida son consumidores: guardan `contentId` mientras la relación existe y una copia textual de título y tipo para explicar el historial si el contenido se elimina.

## Invariantes

- Toda referencia no vacía de una misión pertenece al mismo juego.
- Una regla siempre referencia una misión existente.
- Una sesión programada contiene un día válido de `0` a `6` y una franja existente.
- Una misma regla no contiene dos veces la misma combinación día/franja.
- Una entrada de lista siempre referencia un juego existente.
- IDs internos y etiquetas visibles están desacoplados.
- Cambiar textos de ayuda no altera claves, relaciones ni operaciones.
- Importar o normalizar nunca borra datos existentes para reconstruirlos artificialmente.
- Solo se importan respaldos del formato actual con `schemaVersion: 5`; los formatos anteriores o
  desconocidos se rechazan.

## Ampliaciones funcionales de 3.0

- Inicio configurable y objetivos de periodo calculados desde sesiones y recorridos reales.
- Colección con portadas locales, favoritos, archivo, duplicación, filtros guardados, plantillas,
  edición masiva y detalle independiente. El progreso cuantificable es un registro manual separado.
- Lista y rotación con filtros persistentes, pesos por factor, simulación, movimiento por grupos y
  arrastre de posiciones visibles. La simulación no modifica la lista real.
- Recursos y canales con compatibilidad explícita: sin propiedad significa sin restricciones;
  una lista vacía significa ningún recurso compatible.
- Plan con excepciones individuales y exportación ICS; historial con filtros, estadísticas y CSV.
- Campos tipados, objetivos por actividad, sesiones manuales y temporizador de sesión.
- Configuración con temas guardados, apariencia automática, tamaño de texto, búsqueda, espacios
  independientes y portabilidad parcial. Las preferencias de vocabulario son propias del espacio.
- El espacio principal y el activo no pueden vaciarse ni archivarse desde el administrador de
  espacios. Solo un espacio archivado puede eliminarse definitivamente allí.
- La navegación por teclado, Back y modales protege formularios y datos no guardados en los
  escenarios que admite el navegador. La privacidad no convierte un respaldo completo en anónimo.

Los límites y evidencias están en [renovación 3.0](V3_RENOVACION.md).

Plan muestra primero el selector de vista y el periodo; las misiones activas y las excepciones
son plegables y conservan todas sus acciones. La navegación no cambia las reglas recurrentes.
