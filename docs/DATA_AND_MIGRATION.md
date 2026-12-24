# Datos, persistencia y normalización

> Estado de la implementación 3.0: las claves, el esquema y la normalización descritos aquí
> explican el comportamiento actual, no son límites para futuras versiones. Según la
> [ADR 0004](adr/0004-evolucion-sin-compatibilidad-retroactiva.md), se permite sustituir el formato
> y retirar rutas de legado. Preservar los datos personales con un respaldo y conversión puntual
> verificada, no la representación anterior.

## Estado inicial y privacidad

Las preferencias incluyen `vocabularyProfile` y `customVocabulary`. Los respaldos anteriores que no
los contienen se normalizan al perfil `generic`; un término personalizado vacío usa el valor
genérico de respaldo.

`vocabularyProfile` es global para todo el respaldo. No clasifica individualmente cada actividad:
selecciona una sola presentación para toda la aplicación y `customVocabulary` permite ajustar sus
términos.

Los estados de actividad se conservan como valores compatibles en los respaldos. La presentación
reconoce tanto los estados neutrales actuales (`En curso`, `Repitiendo`) como los alias históricos
(`Jugando`, `Rejugando`) y muestra la etiqueta del perfil activo sin reescribir el dato importado.

`catalogs.ownership` es un catálogo de opciones nuevas, no una tabla referenciada por ID. Al quitar
una forma de acceso, las modalidades existentes conservan su campo `ownership`; las reglas visuales
y presets que dependían de la opción eliminada se descartan. Un catálogo vacío es válido y usa
`Por definir` en formularios nuevos.

`customTheme` incorpora colores independientes para `background`, `container` y `sidebar`. Los
respaldos anteriores reciben valores compatibles durante la normalización.

El JSON incluido es un estado inicial anónimo: conserva solamente catálogos y preferencias estructurales. Juegos, lista, misiones, dispositivos, plataformas de copia, actividad y presets rápidos comienzan vacíos.

`meta.owner` dejó de formar parte del modelo. Los respaldos antiguos que lo incluyan siguen siendo válidos, pero la normalización lo descarta para que no vuelva a persistirse ni exportarse.

## Agregado raíz

`QuestData` es el documento completo del dominio: metadatos, preferencias, catálogos, recursos,
lista, misiones, reglas, excepciones, actividad y actividades. El adaptador de persistencia conserva
las claves históricas `devices` y `games` del formato actual. `catalogs.platforms` guarda los canales
configurables y cada modalidad los referencia mediante `platformId`. Cada actividad contiene
modalidades, recorridos, contenidos y dependencias.

Cada regla de agenda guarda `sessions`: una lista de combinaciones `{ weekday, slotId }`. La duración mínima y máxima sigue perteneciendo a la regla completa. Una lista vacía representa una misión activa sin calendario fijo.

`crossCopyProgress` indica compatibilidad de recorridos entre modalidades mediante valores estables:
`shared`, `separate`, `partial` o `unknown`. La normalización del formato actual acepta sus
iteraciones compatibles y descarta campos que ya no forman parte del modelo al volver a exportar.

Cada recurso conserva `id`, `name`, `kind`, `active`, `priority` y `notes`. Las notas expresan
contexto manual; el uso actual se deriva de las misiones y no se persiste como un rol paralelo.

## Persistencia

`BacklogStorage` es la seam de Application. `browserBacklogStorage` es su adaptador de navegador y usa:

- `backlog-quest:data:v2` como clave actual;
- `backlog-quest:demo-snapshot:v2` como respaldo aislado de una sesión de demostración;
- el JSON incluido si no hay respaldo local válido.

La UI recibe el adaptador desde `app/composition`; no accede directamente a localStorage.

## Datos de demostración

`public/examples` contiene seis respaldos del formato actual segmentados: genérico, videojuegos, lectura,
aprendizaje, proyectos y personalizado/cocina. Cada archivo tiene 15 actividades ficticias y
combina modalidades, formas de acceso, recursos, contenidos, recorridos, estados de lista,
misiones y reglas de calendario. `npm run generate:examples` los regenera de forma determinista y
las pruebas los recorren por el mismo normalizador usado por la importación.

Iniciar una demostración guarda una copia estructural del estado actual en
`backlog-quest:demo-snapshot:v2`. Cargar otro ejemplo reutiliza ese primer respaldo. La sesión
persiste al recargar la aplicación; **Restaurar mis datos** recupera el respaldo y elimina la clave
temporal. **Conservar demo como mis datos** mantiene el ejemplo actual y elimina el respaldo sólo
después de una confirmación.

## Importación

`normalizeBacklog` acepta únicamente documentos compatibles con el formato actual,
`schemaVersion: 2`. Dentro de ese formato, completa campos faltantes razonables, resuelve IDs de
recursos, completa la lista y normaliza relaciones. Los valores existentes tienen prioridad sobre
los defaults.

Un respaldo con `schemaVersion: 1` se rechaza explícitamente como formato anterior no compatible.
Una versión desconocida o un documento sin la estructura mínima de Backlog Quest también se
rechazan; ya no existe una ruta de conversión desde el formato anterior.

Los presets rápidos existentes se conservan. Si no existen o están vacíos, se reconstruyen con todas las copias y se deduplican por biblioteca/propiedad.

Los respaldos compatibles sin catálogo de plataformas lo reconstruyen desde las modalidades y
presets. La normalización separa sufijos de propiedad conservados en el nombre de plataforma usando
los propios datos de cada modalidad; así, variantes de una misma plataforma con propiedades
diferentes convergen en un ID sin depender de nombres codificados.

La normalización crea una regla de presentación por cada propiedad del catálogo. Los respaldos anteriores conservan el comportamiento histórico ocultando `Propio` inicialmente; desde ese momento todas las reglas se guardan como datos configurables, sin lógica especial en la UI.

## Exportación

Se exporta un único JSON UTF-8 con preferencias, catálogos de plataformas y propiedades, dispositivos y relaciones. Antes de descargar se actualiza `meta.updatedAt`; no se fragmentan entidades en archivos independientes.

## Integridad

Las operaciones de Domain actualizan conjuntamente las relaciones afectadas. No se debe modificar una misión, partida, lista o copia de manera aislada desde un componente.

Las relaciones de misión con contenido, copia y partida son opcionales una vez creadas. `contentId`, `copyId` o `playthroughId` vacíos representan una misión que requiere atención. Eliminar un contenido limpia su ID en misiones y partidas, pero conserva snapshots de `contentTitle` y `contentType`. Renombrar o reclasificar un contenido todavía existente sincroniza esos snapshots. Eliminar una copia limpia su referencia en misiones, partidas y Lista; conserva las descripciones históricas de la partida. Eliminar una partida limpia su identificador en las misiones relacionadas. Ninguna operación elimina la misión, sus reglas ni las entradas descriptivas de `activityLog`.

La creación y la conservación tienen reglas diferentes: una partida nueva requiere una copia y un contenido válidos, mientras que una partida existente puede quedar sin cualquiera de esas relaciones después de desacoplarlas.

La normalización conserva arreglos de contenido explícitamente vacíos; no inventa una campaña para
sustituir una decisión del usuario. En iteraciones compatibles del formato actual completa los
snapshots de recorridos a partir del contenido referenciado cuando todavía existe.

Los respaldos compatibles que todavía contienen `weekdays` se normalizan a `sessions` usando
`mission.slotId` como franja de cada día. La exportación elimina `weekdays` para evitar dos fuentes
de verdad.

## Contrato de datos 3.0

La versión de la aplicación es 3.0.0, pero el contrato de respaldo sigue siendo
`schemaVersion: 2`. Los campos opcionales de actividad incluyen favoritos, archivo, portada,
objetivos, campos personalizados, sesiones y progreso cuantificable. El progreso no se deduce del
historial. Los campos anteriores sin tipo mantienen su valor textual. Los objetivos por periodo
pertenecen a las preferencias de cada espacio.

El espacio principal conserva `backlog-quest:data:v2`. Los secundarios usan la misma clave con
sufijo de identificador, además de sus respaldos anteriores y snapshots de demostración. El registro
local conserva nombres y estado archivado. Una importación de conjunto crea espacios nuevos, no
reemplaza el principal. El archivo conjunto `backlog-quest-workspaces` versión 1 puede incluir datos
privados, archivos y respaldos.

El formato `backlog-quest-partial` versión 1 identifica actividades y sus dependencias transitivas,
catálogos o preferencias generales. Se revisa antes de aplicar y no equivale a un respaldo completo.
Los conflictos se rechazan o se resuelven explícitamente por campo. No se importan automáticamente
misiones ni agenda en una importación selectiva. Exportar los datos guardados permite recuperar
información aun cuando una escritura nueva no sea posible.

Ver [auditoría de fase 8](V3_FASE_8.md) para los resultados agregados sin datos personales.
