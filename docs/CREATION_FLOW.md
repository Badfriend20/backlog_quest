# Creación y edición contextual — bloque 2

> Documento histórico del bloque correspondiente. La frontera persistente y las decisiones de corte vigentes están en [CREATION_FINAL_SCHEMA](CREATION_FINAL_SCHEMA.md) y [CREATION_PROGRESS](CREATION_PROGRESS.md).
> Fecha: 24-12-2026. Rama: `refactor/creation-domain`. Parte del
> [modelo objetivo](CREATION_DOMAIN_MODEL.md), no de un requisito de compatibilidad con v2.
> Este incremento funciona en la aplicación de esa rama; todavía no se incorpora a main ni se publica en Pages.

## Guía de uso

1. **Guardar un título:** + Juego (o el nombre del perfil), escribir el nombre y Crear.
   Las notas son opcionales. No aparecen una copia, un contenido principal, una partida ni una misión inventados.
2. **Agregar relaciones mientras se crea:** usar los botones de acceso directo o las pestañas de copias
   y contenidos, junto a General. Se puede volver a General y completar el nombre sin perder lo ya registrado.
3. **Agregar a un título guardado:** abrir su detalle y tocar + Agregar copia o + Agregar contenido.
   Se abre directamente el formulario de esa relación. Guardar y cerrar confirma la operación y vuelve al detalle;
   Descartar vuelve sin guardar. Administrar abre el catálogo del título, donde se editan, duplican y ordenan relaciones.
4. **Registrar un acceso:** escoger un canal o una forma de acceso (por ejemplo, Steam o Propio);
   basta uno de ellos. En lectura puede ser el formato Papel. Los recursos son opcionales.
   Las opciones avanzadas quedan plegadas. Los nombres visibles sustituyen a los IDs técnicos.
5. **Si falta una opción:** Crear plataforma/canal, Crear propiedad/forma de acceso o Crear y vincular dispositivo/recurso.
   Escribir el nombre y agregar; queda seleccionado inmediatamente. Si el nombre ya existe y está disponible,
   se reutiliza la opción. Si el canal tiene una lista restringida, Crear y vincular añade explícitamente la
   compatibilidad para ese recurso. No restringe canales que ya admitían cualquier recurso.
6. **Agregado rápido:** tocar una configuración conocida agrega el acceso al borrador directamente, con los recursos del
   preset que siguen siendo válidos. Si la compatibilidad cambió, abre la relación para revisarla antes de aceptar.
   No crea una partida. Las opciones históricas que no están en el catálogo siguen disponibles para consultar,
   pero no se usan automáticamente como opciones nuevas.
7. **Contenido:** nombre y tipo real (principal, complemento o personalizado); notas opcionales.
   Una actividad puede tener cero contenidos. Repetir no crea por sí mismo un nuevo contenido.
8. **Edición avanzada:** conserva portadas, prioridades, notas, etiquetas, dependencias, privacidad y demás
   datos anteriores. Las plantillas se aplican al borrador; para guardar una plantilla nueva, primero se guarda
   la actividad. Administrar/eliminar una plantilla es una acción explícita de preferencias, no del registro.

## Contrato de guardado y cancelación

| Acción                              | Efecto                                                                                                               |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Agregar dentro de un selector       | Crea/reutiliza en el catálogo **del borrador**; selecciona.                                                          |
| Listo dentro de una relación        | Acepta la edición en el borrador padre. No escribe almacenamiento ni modifica otros registros.                       |
| Descartar dentro de una relación    | Restaura la relación y el catálogo como estaban al empezar a editar ese hijo.                                        |
| Crear / Guardar cambios             | Valida y guarda junta la actividad, las relaciones y los cambios de catálogo utilizados.                             |
| Guardar y cerrar desde el detalle   | Es la confirmación final de esa relación, sin segunda confirmación de un editor general.                             |
| Cancelar / cerrar / Atrás           | Si hay cambios, confirma el descarte; no guarda una relación parcialmente.                                           |
| Deshacer                            | Revierte la operación completa, incluidos catálogo, actividad, lista, presets y reglas de presentación relacionadas. |
| Error de almacenamiento o conflicto | Conserva el borrador abierto y muestra el error. No informa éxito ni modifica estado visible.                        |

Una opción de catálogo creada durante el borrador, pero que ya no utiliza ninguna copia al guardar, se descarta.
Las opciones que existían antes se conservan. Cambiar de canal deselecciona recursos incompatibles del borrador;
si una ejecución o misión abierta usa la relación, se impide el cambio que rompería su vínculo. El retiro histórico
definitivo se implementará al eliminar la duplicación de misiones y recorridos: mientras tanto no se ofrece eliminar
una relación referenciada por historial o misiones. No se reinterpreta ni convierte el histórico al editar una nota.

## Frontera de aplicación

- `domain/model/catalog.ts`: comandos canónicos para alta y habilitación explícita de recursos.
- `shared/kernel/creationDraft.ts`: contrato del borrador del editor, fotografía inicial y catálogos staged.
- `application/creationCatalog.ts`: selección o creación mediante los comandos del modelo objetivo.
- `application/creationTransaction.ts`: comprobar versión del borrador, depurar altas no usadas, validar cambios de
  catálogo y resolver actividad/accesos/contenidos con el núcleo nuevo, proyectar solo el resultado editado y
  aplicar en una única operación al documento todavía usado por las otras pantallas.
- `useBacklogCommands.commitPersisted`: primero prepara y guarda la transacción completa; después actualiza
  el estado y registra un único paso de deshacer. Si falla el guardado, no cierra el editor.
- `GameEditor`, `CopyAccessFields`, `GameContentCard`, `InlineCreateField`: mismas superficies visuales y controles
  reutilizados tanto desde el detalle como desde el alta/edición general. No hay otro CRUD para altas contextuales.

No se persisten dos modelos ni se convierte y normaliza toda la colección por cada alta. El puente acotado es
**temporal**: permite probar las altas en una aplicación utilizable mientras las pantallas que aún leen
`QuestData` siguen funcionando. Los comandos canónicos producen las altas y la proyección preserva
los campos existentes que todavía necesitan las demás pantallas. No se agrega una capa de compatibilidad de
importación permanente.

## Inventario para la envoltura persistente del modelo objetivo

Un espacio deberá persistir un solo documento con identidad de formato, metadatos, datos canónicos de
`QuestModel` y ajustes propios del espacio. El registro de espacios conserva ID, nombre y archivado;
respaldos, recuperación y demos son copias de documentos, no entidades de dominio relacionadas.

| Datos actuales                                                                                                        | Destino durante el corte                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `meta`: título, creación, actualización, procedencia y notas                                                          | Metadatos del espacio                                                                                                     |
| `games`, `copies`, contenidos, plataformas, recursos, propiedad                                                       | Agregados y catálogos del núcleo                                                                                          |
| `queue` con estado/espejos e IDs preferidos                                                                           | Lista ordenada canónica e intención; preferencias de contexto sin estado espejo                                           |
| `playthroughs`, `missions`, `scheduleRules`, `scheduleOverrides`                                                      | Una ejecución, agenda opcional y sesiones reales; conflictos detectados en preflight                                      |
| `activityLog`                                                                                                         | Registro de hechos que aporte valor no deducible; revisar cómo conservar entradas históricas sin duplicar ejecución       |
| Tema, temas guardados, escala, movimiento, compactas, perfil/vocabulario, privacidad, vista activa, módulos de inicio | Ajustes de presentación del espacio                                                                                       |
| Perfiles de franjas, etiquetas, inicio de semana, semanas, rotación, pesos, objetivos periódicos                      | Ajustes de planificación; revisar referencias y reglas de proyección en bloque 3                                          |
| Filtros de lista, colecciones inteligentes, prioridades/estados personalizados                                        | Preferencias de vistas; estados y prioridades canónicos, etiquetas/criterios separados                                    |
| Plantillas de actividad/misión, presets recientes, reglas de visualización de forma de acceso                         | Referencias o configuración del modelo objetivo, sin copias de entidades vivas; regeneración explícita de IDs del espacio |
| Claves de storage, copia anterior, demo, protección de otra pestaña, importación de paquetes de espacios              | Infraestructura de persistencia y recuperación; sustituir en bloques 3–5                                                  |

En el bloque 3 se adaptarán los lectores y escritores de recorridos/agenda y se cerrará el formato de trabajo
canónico. En el 4 se terminarán las fronteras de configuración y espacios. El 5 verificará y hará el corte
único con respaldo, informe de transición, comprobación de invariantes y eliminación del puente temporal.
El bloque 3 asignó v3 al documento transitorio de ejecuciones; véase [CREATION_EXECUTION_FLOW](CREATION_EXECUTION_FLOW.md). Todavía no se convierte un respaldo personal ni se conserva v2 como contrato futuro.

## Pruebas

- `creationTransaction.test.ts`: unidad de alta, proyección canónica, relaciones opcionales, opciones compartidas,
  abandono de opciones del borrador, incompatibilidad, conflicto y protección de historial.
- `CreationFlow.test.tsx`: interacción con la aplicación real en DOM simulado (React), alta mínima, acceso y contenido
  desde detalle, dos copias, reutilización de preset, cancelación de hijo/padre, deshacer, fallo de storage/reintento y lectura.
- `scripts/smoke-creation.mjs`: navegador Chromium con escritorio 1280 y móvil 390, recarga y capturas de UI.
  También se actualizaron las pruebas históricas de fases 4, 6 y 7 por los cambios intencionales del contrato.
  Las workflows de validación y de navegador incluyen la rama de trabajo. El navegador real no estuvo
  disponible en el entorno local durante este bloque: su ejecución física y la revisión de capturas quedan pendientes.

**Actualización del bloque 4:** la envoltura por espacio se implementó como v4, con una sola escritura normal. Véase [CREATION_WORKSPACE_FLOW](CREATION_WORKSPACE_FLOW.md). El bloque 5 elimina las estructuras de conversión y comprueba los datos.
