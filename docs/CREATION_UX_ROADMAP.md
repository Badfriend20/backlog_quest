# Plan de mejora: crear por intención, no por estructura de datos

**Propuesta de trabajo — no implementada.** Derivada de la [auditoría de creación](CREATION_UX_AUDIT.md).
El objetivo es poder iniciar un espacio y mantener títulos, relaciones y recorridos sin crear
o modificar JSON a mano ni conocer el modelo técnico. Esta propuesta debe validarse por
escenarios de usuario, no solo por el cumplimiento del diseño.

## Reglas no negociables para el trabajo

- Mantener lenguaje visual, componentes, espaciados, temas, portadas y estructura de navegación
  existentes. Solo intervenir donde se crea, edita, vincula o repara una entidad.
- El usuario no debe saber IDs ni el orden interno del agregado. Mostrar nombres, descripciones
  cortas y ejemplos en contexto; conservar IDs ocultos salvo herramientas técnicas.
- No imponer un asistente largo para altas sencillas. Revelar datos avanzados cuando aporten valor.
  No obligar a preparar catálogos globales para comenzar una tarea específica.
- El mismo control de alta/edición de copia, contenido, dispositivo, canal y forma de acceso
  se reutiliza desde los distintos puntos de entrada. Nada de segundos CRUD divergentes.
- Diferenciar lo necesario para **guardar en biblioteca**, **registrar historial** y
  **empezar/continuar un seguimiento**. No sacrificar casos legítimos sin relaciones para
  simplificar el primer flujo.
- No crear registros, horarios o relaciones ficticias para satisfacer un formulario.
  Distinguir selección vacía, por confirmar, incompatibilidad y referencia histórica.
- Preservar documento `schemaVersion: 2`, relaciones válidas, IDs estables y datos exportados
  mientras sea posible. Un cambio de semántica o formato necesitaría decisión documentada,
  migración reversible y pruebas específicas. No modificar respaldos reales durante pruebas.
- Los flujos que vinculen varias entidades deben validar todo antes de aplicar los cambios
  coordinados y explicar el resultado. Guardar, cancelar, volver y deshacer tendrán un
  contrato visible y testeado. El catálogo compartido es propio del espacio, no global entre
  espacios.

## UX objetivo

En vez de comenzar con la pregunta «¿quieres crear una copia o una partida?», usar una tarea
concreta. Para videojuegos:

| Intención                                  | Entrada sugerida                      | Resultado esperado                                                                                                                                           |
| ------------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Solo quiero guardar un juego               | + Juego                               | Nombre, acceso opcional y guardado; puedo completar los demás datos después.                                                                                 |
| Ya tengo este juego en Steam               | Agregar acceso/copia desde el detalle | Canal/plataforma, forma de acceso, dispositivos opcionales. Elijo los existentes o creo lo que falta sin salir.                                              |
| También lo tengo en Nintendo               | Agregar otra copia                    | Nueva modalidad del mismo juego, sin duplicar título ni historial.                                                                                           |
| Quiero agregar un DLC                      | Agregar contenido desde su sección    | Contenido identificado; no crea una partida ni otra licencia automáticamente.                                                                                |
| Quiero empezar a jugar                     | Empezar / Activar misión              | Elijo contenido y cómo lo voy a jugar o completo requisitos inline; una partida nueva o existente se vincula explícitamente. Planificar horario es opcional. |
| Ya lo terminé en el pasado                 | Registrar partida anterior            | Contenido, acceso y fechas conocidas; se conserva la historia sin crear misión activa.                                                                       |
| Quiero rejugar o continuar                 | Nueva partida / Continuar partida     | Dos acciones diferentes: preservar recorridos anteriores, seleccionar el que continúa.                                                                       |
| Quiero cambiar de dispositivo o plataforma | Cambiar vínculo desde misión/partida  | Se explica si sigue la misma ejecución o empieza otra, usando la compatibilidad existente.                                                                   |

Los verbos exactos y la decisión de mostrar «acceso» junto a «copia» son propuestas, no nombres
aprobados; deben adaptarse al perfil. Los flujos son los mismos para Lectura, Aprendizaje,
Proyectos y Genérico, con ejemplos diferentes. Evitar convertir el esquema de videojuegos en
requisito artificial para lectura, por ejemplo obligar a inventar un equipo físico.

### Boceto de flujo de inicio

```mermaid
flowchart TD
  A[Agregar juego: nombre] --> B{Qué quieres hacer}
  B -->|Solo registrar| C[Guardar en biblioteca]
  B -->|Agregar acceso| D[Elegir o crear plataforma y forma de acceso]
  D --> E[Elegir o crear dispositivos si aplica]
  E --> C
  B -->|Empezar a jugar| F[Elegir contenido o crear uno]
  F --> D2[Elegir o crear acceso y recurso]
  D2 --> J{Nueva o continuar partida}
  J --> S[Horario opcional y resumen]
  S --> G[Guardar cambios y activar misión]
```

No obliga a visitar todas las etapas si los datos ya existen. Se puede cancelar o retroceder
sin perder el borrador del padre; si un alta de catálogo se confirma por separado, indicar que
ya se guardó y que quedará disponible para otros títulos. No confundir guardar una licencia con
iniciar una misión.

## Fases propuestas y entregables

### Fase 0 — caracterización y contrato de producto (esta auditoría)

- Documentar modelo, flujo y evidencia, identificar fuentes de verdad y separar propuestas.
- Acordar la semántica de partida, continuidad entre copias y recurso opcional en perfiles
  no orientados a dispositivos.
- Añadir casos de aceptación nuevos a la matriz. Pendiente de implementar suites permanentes
  que exijan los resultados corregidos; no usar las reproducciones del bug como resultado deseado.

### Fase 1 — rutas directas y primer alta completo (P0/P1: UX-01/02/03/04/06/07/08)

1. En el detalle, cada tarjeta Copias, Contenidos y Partidas muestra acción contextual para
   añadir o administrar sin navegar siempre por General. En el estado vacío explicar para qué
   servirá y cómo llenar el primer registro.
2. Mantener edición avanzada, pero presentar por defecto solo nombre y acciones de intención.
   Si existe un único contenido elegido/generado, mostrarlo en lenguaje natural; si hay varios,
   pedir decisión. No generar uno si el usuario expresó que no hay contenidos.
3. Reutilizar formularios de catálogo en los selectores dependientes. Alta inline o modal
   subordinado, seleccionar automáticamente el registro nuevo y volver al contexto original.
   Al faltar algo, mostrar exactamente qué falta y una acción de resolución, no un botón
   permanentemente deshabilitado con explicación solo en tooltip.
4. Hacer que el agregado rápido sea realmente rápido cuando haya presets y dejar un solo
   flujo de alta básica en estados vacíos. Prioridad, notas avanzadas, sesión ideal y cross-save
   van en una sección secundaria mientras conservan sus defaults existentes.
5. Diseñar el guardado de una operación compuesta: borrador de padre, hijos y resolución de
   catálogos; guardar una transacción lógica o avisar inequívocamente de altas independientes.
   Conservar la edición individual de relaciones existentes y el deshacer; no romper importación.
6. Evitar iniciar misión desde una copia incompatible sin salida. El estado de preparación
   debe derivarse de las reglas de dominio y distinguir motivo, reparación y opción de guardar
   para más tarde.

Archivos iniciales: `ActivityDetail`, `GameEditor`, sus paneles/controladores, `MissionEditor`,
`DeviceEditorModal`, selectores de recurso, fachada `useBacklogCommands`. Las reglas se deben
compartir en la capa de aplicación/dominio apropiada; no duplicarlas en componentes.

### Fase 2 — partida, misión y coherencia de progresos (UX-09/10/11/12/14)

1. Definir dos intenciones explícitas: Nueva partida y Continuar partida. No reutilizar otro
   contenido ni otra copia sin elección consciente. Nunca sobrescribir una partida cerrada.
2. Exponer la identidad y estado de la partida elegida en el formulario de misión.
   Al cambiar plataforma/dispositivo, validar pertenencia al juego, compatibilidad,
   estado, vínculo actual y semántica de cross-save. `partial` no identifica por sí mismo
   cuáles pares son compatibles; no inferirlos.
3. Un solo comando para editar una ejecución activa: o sincroniza misión y recorrido (y
   preferencia si corresponde), o redirige a la edición de misión. Los datos de historial,
   si se editan, tienen otro contrato. No arreglar descripciones históricas involuntariamente.
4. Ampliar integridad y estados de atención para detectar divergencias de contenido/copia/recurso
   y recursos incompatibles; diferenciar advertencias de histórico válidas de errores operativos.
   Las opciones de reparación deben incluir elegir un vínculo existente, crear uno nuevo,
   o conservar el histórico desacoplado donde aplique.
5. Establecer una única regla de numeración para ejecuciones nuevas (sin renumerar automáticamente
   las previas); separar número, repeticiones, terminaciones, fechas, estado y tiempo acumulado.
   Para activación real establecer fecha inicial si faltaba. Definir cómo conciliar una
   terminación manual con estadísticas, sin falsificar sesiones históricas.
6. Horario opcional sin preprogramar lunes por sorpresa; agendar solo si se selecciona.
   Conflictos y reemplazos deben ser explícitos y atómicos.

**Nota de orden:** antes de publicar un nuevo flujo que inicie o continúe misión, resolver los
bloqueos críticos UX-09/10/11 relacionados. Fase 1 puede entregar altas y enlaces sin tocar
activación; el tramo de activación se integra con Fase 2, no se libera con pérdida de identidad.

### Fase 3 — espacios contextualizados y vocabulario transversal (UX-05/13/15)

- Durante «Nuevo espacio», elegir qué voy a organizar: genérico, videojuegos, lectura,
  aprendizaje, proyectos o personalizado; nombre/tema conservan el diseño actual.
- Distinguir alta nueva desde cero (sin catálogos específicos heredados), reutilizar configuración
  elegida del espacio actual (canales, recursos, accesos, preferencias compatibles) y duplicar
  todo, con resumen de lo que se copiará. Nunca copiar actividad o historia en alta vacía.
  Preservar la opción de duplicación existente.
- Proponer valores iniciales útiles, no imponerlos. Dejar explícito qué valores son sugeridos y
  editables; permitir crear cualquier catálogo desde su punto de uso.
- Aplicar vocabulario incluyendo ayudas y mensajes de bloqueo, no solamente títulos. Permitir
  ejemplos de cada perfil sin cargar datos demo como requisito. Cuidar singular/plural y
  términos diferentes de estado, recorrido, misión y sesión.
- Aclarar plantilla de actividad (configuración reutilizable), preset de acceso y duplicar
  actividad (nuevos IDs sin historial). Revisar qué preferencias contienen referencias del
  espacio origen antes de ofrecer herencia selectiva.

### Fase 4 — verificación de autonomía y entrega

- Repetir los flujos siguientes en escritorio y viewport móvil, después de recargar y exportar/
  reimportar un respaldo. Probar navegación por Atrás, cierre modal, Escape y cancelación.
- Ejecutar `npm run validate`, suites de browser de CI y la matriz específica nuevo/edición/
  reparación. Verificar que la colección existente conserva títulos, portadas, orden de Lista,
  dispositivos, misiones válidas, histórico, privacidad, preferencias y temas.
- Entregar por fases con pruebas antes de main y comprobar despliegue de cada incremento.
  Actualizar docs de arquitectura, contrato funcional y changelog afectados; no crear una
  versión paralela de la aplicación.

## Matriz de aceptación propuesta

| Caso | Escenario desde UI (sin JSON manual)                                                                        | Evidencia de éxito                                                                                      |
| ---- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| AC01 | Espacio vacío, crear un juego por nombre para revisarlo luego.                                              | Un juego, una entrada de Lista; relaciones opcionales no bloquean.                                      |
| AC02 | Juego sin canales, recursos ni accesos específicos. Agregar copia Steam y dispositivo Ally desde el título. | Se eligen/crean entidades con nombres, se seleccionan automáticamente; compatible y persistente.        |
| AC03 | Steam y Nintendo para el mismo juego; asociar Laptop y Ally a Steam.                                        | Un juego, dos copias, recursos correctos en cada copia y posibilidad de compartirlos con otros títulos. |
| AC04 | Añadir DLC desde detalle, y comenzar partida de él sin regresar manualmente a configuración.                | Nuevo contenido vinculado; una misión y una partida nuevas consistentes.                                |
| AC05 | Tengo partida de campaña pausada y quiero comenzar DLC en otra copia.                                       | Preserva campaña, ID, notas y fecha; crea otra partida.                                                 |
| AC06 | Continuar una partida pausada del mismo contenido y acceso.                                                 | Reutiliza ID explícitamente; mantiene historia y activa relación correcta.                              |
| AC07 | Registrar una ejecución previa completada, sin misión ni calendario.                                        | Historial correcto; ninguna misión/agenda falsa; contadores según regla acordada.                       |
| AC08 | Cambiar copia/recurso de misión activa o editar recorrido vinculado.                                        | Misión, recorrido y relación de recurso consistentes o cambio bloqueado con reparación.                 |
| AC09 | Eliminar una copia asociada a historial y reparar la misión.                                                | Histórico preservado, alerta útil, posibilidad de elegir copia existente o crearla.                     |
| AC10 | Alta de relación en un juego nuevo y cancelación; alta en juego guardado y cancelación.                     | Guardado/cancelación conforme al contrato visible; sin relaciones huérfanas inesperadas.                |
| AC11 | Espacio de lectura desde gaming, elegir comenzar limpio.                                                    | Biblioteca vacía, perfil adecuado y sin catálogos de videojuegos; principal intacto.                    |
| AC12 | Registrar un libro físico o digital y comenzar lectura sin JS/JSON ni dispositivo inventado.                | Se usa la política de recurso acordada para este escenario y no se falsifican relaciones.               |
| AC13 | Crear espacio reutilizando catálogos elegidos o duplicar.                                                   | Solo las categorías elegidas se heredan al alta; al duplicar se conserva todo el origen.                |
| AC14 | Retroceder desde alta anidada, recargar y exportar/reimportar.                                              | Se conserva el contexto según política; IDs y relaciones compatibles sobreviven.                        |
| AC15 | Crear misión con y sin horario y luego resolver conflicto de agenda.                                        | Ninguna cita por defecto no elegida; no aplaza misiones inesperadamente.                                |
| AC16 | Crear relaciones en Genérico, Lectura, Aprendizaje y personalizado.                                         | Etiquetas y ejemplos coherentes, misma lógica sin CRUD duplicados.                                      |

Criterio práctico de éxito: una persona que no conoce el modelo puede terminar AC01–AC04 y
AC11/12 sin explicación externa. La prueba no exige aprender una ruta de configuración ni
usar importación. La captura del estado final (JSON sintético) es evidencia adicional, no una
instrucción al usuario.

## Decisiones a cerrar antes del cambio funcional

- **Recurso en ejecución:** se recomienda que el recurso sea opcional cuando no aporta valor,
  de manera explícita y sin crear un registro falso. Actualmente la misión lo exige. Validar
  si videojuegos conserva la exigencia durante misión y si otros perfiles ofrecen «No aplica»;
  revisar efectos en rotación, calendario, alertas y métricas.
- **Reanudación multiplataforma:** proponer que una partida siga siendo la misma cuando el
  usuario la continúa conscientemente y declara continuidad real, y que una nueva licencia con
  progreso independiente cree otra ejecución. `shared/separate/partial/unknown` por copia no
  equivale a un mapa de compatibilidad entre copias. Decidir política con casos reales.
- **Contenido por defecto:** recomendar contenido principal implícito o mostrado de manera
  comprensible en el alta simple; permitir no crear contenido en mera catalogación si así se
  elige. El comportamiento actual genera uno al crear sin contenidos; no migrar masivamente.
- **Guardado y cancelación:** decidir un contrato principal para una operación compuesta.
  Recomendar todo lo específico de la tarea en un borrador hasta confirmar, salvo altas de
  catálogo expresamente confirmadas como reutilizables. Documentar qué hace deshacer.

Son decisiones propuestas, no cambios aprobados al modelo; validar con Alberto durante las
revisiones. La estética no es objeto de redecisión. No bloquear mejoras reversibles de acceso
y claridad mientras se cierran las decisiones de semántica.
