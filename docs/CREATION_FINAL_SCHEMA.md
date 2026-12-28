# Documento definitivo de espacio — v5 (bloque 5)

Este es el contrato que implementa la rama de creación. No describe los datos de
producción publicados antes del corte. El usuario ha autorizado cambiar todos los
contratos anteriores; no hay migración automática ni lectores de v1–v4 en el runtime.

## Fuente de verdad y límites

El documento tiene la raíz `format: "backlog-quest-space"`, `schemaVersion: 5`,
y las siguientes propiedades:

| Sección    | Responsable                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------- |
| meta       | Nombre, fechas, procedencia y notas del espacio.                                                                                |
| settings   | Apariencia, vocabulario, preferencias, filtros, plantillas y planificación.                                                     |
| catalogs   | Canales (`channels`), recursos (`resources`), métodos de acceso (`accessMethods`), clases de recurso, estados y prioridades.    |
| activities | Registros de actividad, accesos, contenidos, recorridos, progreso, sesiones y otros hechos propios.                             |
| queue      | Clasificación manual, orden, preferencia de acceso/recurso, asignación fija opcional, intención de repetición y disponibilidad. |
| events     | Bitácora de actividad; no es otra fuente de terminaciones ni de agenda.                                                         |

En una entrada de `queue`, `deviceFixed: true` convierte `preferredResourceId` (y
`preferredAccessId` si se especifica) en una restricción de la rotación; sin ese indicador,
la selección sigue siendo automática. La asignación es intención para recorridos futuros,
no un vínculo de propiedad ni una modificación de los recorridos históricos. Un recurso inactivo
conserva la intención, pero no produce recomendaciones hasta estar disponible.

`src/shared/kernel/spaceRecords.ts` define los registros persistentes;
`spaceValidation.ts` verifica su estructura y `spaceDocument.ts` es el único
lector/escritor completo. `integrity.ts` del dominio y `shared/kernel/integrity.ts`
verifican las relaciones y restricciones. `QuestData` es una proyección de trabajo
de las pantallas, no un segundo formato de almacenamiento.

- Un acceso se guarda en `activity.accesses`, con ID propio, `channelId`, forma de
  acceso opcional (`accessMethod`) y `resourceIds`. Las etiquetas de canal y
  recurso son consultas del catálogo, no vínculos por texto duplicados.
- Un recorrido se guarda en `activity.journeys`. Su ID identifica también la
  misión de pantalla mientras esté abierto. Ámbito: actividad completa o contenido.
  Contexto: acceso/recurso opcionales. Estado: planificado, activo, pausado, aplazado,
  terminado, completado o abandonado. Si cambia el contexto, queda el contexto anterior.
- La agenda (franjas, duración, excepciones) pertenece al recorrido. Un plan sin
  calendario fijo es válido. No hay tablas raíz de misiones, partidas, reglas ni excepciones.
- Los recorridos cerrados guardan resultado, fecha final si se conoce y una captura
  de nombres históricos; la agenda previa puede conservarse como hecho histórico, pero
  deja de proyectarse en el plan y la misión deja de existir como tarea abierta. Se protege la
  identidad de las relaciones referenciadas; una captura histórica no exige mantener
  los nombres actuales iguales.
- El progreso guarda `checkpoint`, `lastPlayedAt` y `untrackedCompletions`:
  terminaciones totales = terminaciones históricas sin recorrido individual + recorridos
  que terminaron la actividad. Repeticiones = máximo de 0 y terminaciones totales - 1.
  No se almacena un contador adicional de repeticiones. Los resultados de contenido
  sin terminación global y los abandonos no cuentan como terminación de actividad.
- Se mantienen clasificación de actividad/contenido, orden y estado de la cola,
  notas y preferencias como decisiones de producto: no son otra tabla de recorridos.
  Algunas vistas todavía usan nombres internos anteriores (p. ej. `games` y `copies`)
  porque presentan las entidades actuales; no se aceptan esas claves como documento v5.

## Espacios y transferencias

- Claves de navegador aisladas v5 para datos, espacio activo, registro de espacios,
  recuperación y demo. Un espacio nuevo arranca sin registros personales; no examina
  ni borra las claves del legado.
- Exportar/guardar/recargar y duplicar pasan por el mismo documento v5. Los paquetes
  de espacios y las exportaciones parciales tienen versión 5. Las parciales de
  actividades admiten recorridos cerrados; para conservar abiertos se usa el espacio completo.
- Los seis ejemplos son ficticios y generados directamente como v5 mediante
  `npm run generate:examples`. El JSON inicial es un espacio vacío.
- El lector rechaza versiones diferentes, campos raíz ajenos y referencias inválidas.
  Una escritura inválida no pisa el respaldo válido; al importar se verifica
  antes de reemplazarlo. No intentar reparar a escondidas una relación incompleta.

## Conversión puntual de Alberto

Cuando entregue el último JSON de su aplicación (o el paquete de espacios si usa
varios), conservar el original intacto. Preparar la transformación fuera del runtime
y fuera del repositorio, en una copia. Comparar inventario, relaciones, partidas,
fechas, estados, notas, terminaciones, progreso, agenda, preferencias, portadas y
privacidad. Separar los hechos ambiguos y consultar antes de deducirlos. No agregar
fechas, recorridos ni relaciones ficticios por obligación de una estructura. El
resultado debe poder pasar el mismo lector que usa la aplicación y conservarse
en un ciclo de importación/exportación/recarga. `node scripts/audit-private-backup.mjs
/ruta/archivo-v5.json` verifica localmente el documento sin imprimir sus datos.

La publicación es una operación separada: no está aprobada hasta comprobar el
respaldo convertido y los flujos de aceptación. Ver
[CREATION_PROGRESS.md](CREATION_PROGRESS.md) para el estado verificable.
