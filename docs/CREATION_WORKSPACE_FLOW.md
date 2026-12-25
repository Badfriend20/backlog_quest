# Bloque 4 — Crear y reutilizar espacios independientes

> Documento histórico del bloque correspondiente. La frontera persistente y las decisiones de corte vigentes están en [CREATION_FINAL_SCHEMA](CREATION_FINAL_SCHEMA.md) y [CREATION_PROGRESS](CREATION_PROGRESS.md).

## Recorrido del usuario

- Desde el nombre del espacio en la cabecera o Configuración → Espacios independientes,
  elegir **Nuevo espacio**. Introducir un nombre y elegir qué se quiere organizar:
  general, videojuegos, lectura, aprendizaje, proyectos o un vocabulario personalizado.
- El perfil general es el valor inicial y el nombre es el único texto obligatorio.
  Cambiar de perfil cambia las palabras, no crea actividades ni relaciones ficticias.
- El resultado por defecto contiene cero actividades, ejecuciones, agenda, historial,
  canales, recursos y formas de acceso. Solo contiene los ajustes y estados básicos
  propios de la aplicación. Se abre en la colección, no en el dashboard heredado.
- Las sugerencias iniciales son opt-in, exclusivamente nombres editables de formas
  de acceso y clases de recurso. No crean equipos, tiendas, libros ni juegos reales.
- «Reutilizar configuración de otro espacio» es opcional y está plegado. Seleccionar
  el origen y marcar canales, recursos y formas de acceso individualmente o por grupo.
  Cambiar de origen desmarca lo elegido. Solo elementos activos son seleccionables.
  Apariencia y planificación son opciones independientes, desactivadas por defecto.
- La selección recrea entidades con identidades nuevas. La compatibilidad de un canal
  se limita a recursos seleccionados; si queda vacía no equivale a acceso irrestricto.
  No se arrastran notas privadas de recursos, historial, filtros, colecciones, objetivos,
  plantillas, presets, reglas personales ni el vocabulario del origen. Se conserva la
  privacidad por defecto y la confirmación destructiva.
- Descartar no escribe nada. Crear guarda el espacio activo, registra y guarda el nuevo
  documento, cambia la selección y recarga. Los espacios están aislados por clave.
- **Duplicar espacio** (Administrar espacios) es una operación diferente. Muestra la
  cantidad de actividades, recorridos e inclusión de privados; requiere marcar
  «Copiar todo». Conserva todos los hechos y ajustes, reconstruye las identidades y
  sus referencias en el nuevo ámbito, no modifica el origen ni cambia de espacio.
- Archivar, vaciar, eliminar y recuperar siguen separados. Vaciar conserva los
  catálogos propios, no es el procedimiento recomendado para crear un espacio.
  Principal y activo están protegidos frente a esas acciones de administración.

## Frontera de almacenamiento elegida

`spaceDocument.ts`: formato `backlog-quest-space`, `schemaVersion: 4`.

| Sección           | Contenido                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| meta              | Nombre del espacio y metadatos                                                                   |
| settings          | Preferencias, vocabulario, filtros, plantillas y configuración propia                            |
| catalogs          | Canales, recursos, formas de acceso, tipos y estados/prioridades                                 |
| activities        | Actividades y su contenido/accesos; sin partidas incrustadas, progreso base                      |
| queue             | Intención/orden de la cola                                                                       |
| executions        | Recorridos canónicos con contexto y agenda, una identidad de proyección para la misión si existe |
| events            | Eventos y actividad reciente                                                                     |
| pendingConversion | **Solo durante el desarrollo y preflight**: hechos antiguos todavía no convertidos               |

La única escritura completa normal usa este documento (guardar, reemplazar,
exportar, duplicar, vaciar, registrar un espacio y guardar una demo). No se escriben
simultáneamente las estructuras v2/v3. El lector reconstruye las proyecciones en
memoria para las pantallas. Las completaciones de recorridos gestionados se cuentan
desde la ejecución; el progreso previo y sus posibles discrepancias quedan como base
y ajuste hasta compararlos en el preflight. Un espacio nuevo no contiene
`pendingConversion`. La envoltura contiene aún tipos y campos internos de transición;
el objetivo del bloque 5 es retirar los contratos restantes y convertir hechos una vez.

El paquete completo de espacios usa versión 2; incluye los documentos, archivados,
respaldos anteriores y snapshots de demo. Los respaldos de recuperación se mantienen
exactos hasta la conversión. La importación del paquete agrega espacios nuevos, no
reemplaza los existentes. Los lectores de documentos v2/v3 y paquetes v1 son
exclusivamente herramientas de transición, no un requisito de compatibilidad del producto.
**Ratificación posterior:** no hace falta migración automática ni importación de documentos
anteriores en la aplicación definitiva. Alberto puede facilitar su último JSON para convertirlo
fuera del runtime una única vez; la nueva aplicación podrá empezar limpia e importar ese documento.
Retirar los lectores de legado y cambiar las claves si conviene. Ver
[ADR 0004](adr/0004-evolucion-sin-compatibilidad-retroactiva.md).
La exportación parcial de una actividad con ejecución gestionada abierta se rechaza
con una indicación de usar el espacio completo (una parcial no contiene esa misión
ni su agenda). Revisar la transferencia parcial en el corte.

## Implementación y comprobación

- `workspaceCreation.ts`, `workspaceCopy.ts`, `workspaces.ts`: construcción,
  selección y duplicación con identidades independientes.
- `WorkspaceCreateModal.tsx`, `WorkspaceCatalogOptions.tsx`,
  `WorkspaceDuplicateModal.tsx`, `WorkspaceSettings.tsx`, `AppTopbar.tsx`: UX
  usando componentes visuales existentes.
- `browserBacklogStorage.ts`, `workspaceManagement.ts`, `spaceDocument.ts`,
  `executionDocument.ts`: persistencia, recuperación y recarga.
- Pruebas de dominio, documento, almacenamiento y DOM React: espacio vacío,
  elección de contexto y categorías, cancelar, confirmación de duplicado,
  remapeo de referencias, agenda, recarga, aislamiento del principal y límites
  de exportación parcial. `smoke-creation.mjs` comprueba el documento nuevo en
  escritorio y móvil; requiere ejecutar Chromium. Los smokes históricos utilizan
  un adaptador de aserciones temporal, separado del código de aplicación.

Consultar el resultado de validación y punto de retoma en
[CREATION_PROGRESS](CREATION_PROGRESS.md). No se cambia main ni el respaldo
personal hasta completar el bloque 5.
