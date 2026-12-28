# Backlog Quest

Backlog Quest organiza una colección personal de actividades, sus formas de acceso, recorridos,
misiones y planificación. Conserva una identidad de aventura sin asumir que las actividades son
videojuegos.

## Reconstrucción 5.0

Desde el 28-12-2026 existe una iniciativa greenfield. Para avanzar la reconstrucción,
consultar primero [AGENTS.md](AGENTS.md) y seguir `docs/transformation/PROGRESS.md` de la
rama remota `transformation/v5`. Este CONTEXT y los documentos históricos describen
producción 4.0.6; no perpetuar sus contratos en 5.0. Main continúa sirviendo la versión
estable hasta el corte del bloque 6.

## Mantenimiento y publicación

Backlog Quest está publicado en [GitHub Pages](https://badfriend20.github.io/backlog_quest/).
La renovación de fases 0–9 terminó; consultar el [checklist histórico](docs/V3_CHECKLIST.md) para
evidencia y aceptación física pendiente, no para iniciar fases nuevas.

- Trabajar desde `main` actualizado. Por defecto, el usuario autoriza implementar, validar,
  integrar a `main` y publicar todos los cambios solicitados, sin pedir aprobación adicional.
- Usar ramas y PR para validar cuando convenga. No dejar cambios terminados sin integrar, salvo
  instrucción expresa del usuario o bloqueo técnico real. No publicar con pruebas fallidas.
- Backlog Quest tiene un único usuario y un único agente desarrollador. Según la
  [decisión de evolución del 24-12-2026](docs/adr/0004-evolucion-sin-compatibilidad-retroactiva.md),
  no se exige compatibilidad retroactiva de esquemas, contratos internos, respaldo JSON ni
  implementaciones anteriores. Adoptar la mejor solución, incluso si rompe el contrato.
- Separar cambios incompatibles de pérdida de información: resguardar y convertir los datos
  reales necesarios; validar relaciones y resultados, no mantener formatos antiguos por defecto.
  No ejecutar operaciones destructivas fuera del alcance solicitado.
- Ratificación del 25-12-2026: tampoco se requiere migración automática al iniciar o actualizar
  la aplicación, ni importación directa de JSON de formatos antiguos. Alberto puede aportar su
  último respaldo y el agente adaptarlo al modelo definitivo fuera de la aplicación, una única vez.
  El nuevo runtime debe leer/escribir solamente el formato elegido; si conviene, puede iniciar
  vacío con nuevas claves de almacenamiento e importar el JSON convertido de forma explícita.
- Mantener las validaciones de CI y comprobar el despliegue; nunca publicar con fallos conocidos.
- Las pruebas físicas se realizan en Pages; documentar incidencias y resultados sin datos privados.
- Actualizar documentación y changelog junto con cada cambio relevante.

## Refinamiento visual

Consultar [UX_VISUAL_REVIEW.md](docs/UX_VISUAL_REVIEW.md). Evaluar alternativas internamente y
aplicar la mejor; trabajar solo la pantalla solicitada y publicar cada entrega validada.

## Autonomía de creación

Al trabajar en creación, relaciones, copias, partidas o espacios, consultar primero
[contrato v5](docs/CREATION_FINAL_SCHEMA.md), [auditoría de autonomía](docs/CREATION_UX_AUDIT.md)
y [plan](docs/CREATION_UX_ROADMAP.md). Para el trabajo de creación, leer además
[modelo objetivo](docs/CREATION_DOMAIN_MODEL.md), [creación contextual](docs/CREATION_FLOW.md), [ejecuciones](docs/CREATION_EXECUTION_FLOW.md), [espacios](docs/CREATION_WORKSPACE_FLOW.md) y [seguimiento de bloques](docs/CREATION_PROGRESS.md).
Las altas, las ejecuciones y los espacios se conectaron al núcleo nuevo. El [documento v5](docs/CREATION_FINAL_SCHEMA.md) reemplaza las escrituras y lectores anteriores; el respaldo real se convirtió y auditó por separado. Consultar el seguimiento para evidencia de publicación y retomar el refinamiento en main después del corte. La auditoría original describe el estado histórico de 3.0.0, no el contrato actual.
Preservar el lenguaje visual; evaluar recorridos desde datos vacíos, no solo desde respaldos
poblados. Si una acción de guardado está deshabilitada por validación, mostrar el motivo concreto
junto al control y cómo resolverlo. No obligar a navegar fuera del editor para resolver relaciones
que se pueden elegir o vincular en contexto; cualquier alta o vínculo nuevo requiere intención
explícita y se persiste junto al registro, no antes. Distinguir corrección de un dato erróneo
de un cambio real que sí genera historial. El usuario debe poder crear o resolver relaciones en contexto sin conocer IDs ni
preparar JSON manualmente. Los contratos existentes son una referencia del estado actual,
no restricciones de diseño. Las decisiones de semántica del producto deben resolverse; la elección técnica está delegada.

## Language

**Actividad**:
Registro principal que una persona quiere realizar, completar o repetir.
_Avoid_: Juego como término universal, elemento

**Colección**:
Vista que reúne todas las actividades sin imponer el orden de ejecución.
_Avoid_: Biblioteca como término universal, Lista

**Modalidad**:
Forma concreta de realizar una actividad, definida por un canal, una forma de acceso y cero o más
recursos compatibles.
_Avoid_: Copia como término universal, actividad

**Canal**:
Origen, formato, plataforma, servicio o entorno al que pertenece una modalidad.
_Avoid_: Recurso, colección

**Forma de acceso**:
Condición mediante la cual una modalidad está disponible, como propiedad, préstamo, suscripción o
acceso gratuito.
_Avoid_: Propiedad como término universal, canal

**Catálogo de formas de acceso**:
Opciones disponibles para crear modalidades y agregados rápidos. Eliminar una opción no reescribe
las modalidades existentes: su texto queda como valor histórico, pero deja de ofrecerse para
nuevos vínculos. Si el catálogo está vacío se usa `Por definir`.
_Avoid_: Referencia obligatoria por ID, borrado de valores históricos

**Recurso**:
Equipo, herramienta, espacio, medio o entorno concreto usado para realizar una actividad.
Las notas conservan el contexto manual; las misiones activas describen su uso actual.
_Avoid_: Canal

**Contenido**:
Parte identificable y ordenable dentro de una actividad. Las misiones y los recorridos lo
seleccionan, pero no son propietarios de su identidad.
_Avoid_: Texto libre de misión, recorrido

**Recorrido**:
Ejecución concreta e histórica de una actividad. Puede conservarse aunque posteriormente pierda
alguna relación con contenido o modalidad.
_Avoid_: Sesión programada, porcentaje global

**Misión**:
Objetivo activo que puede vincularse a una actividad, contenido, modalidad, recurso, recorrido y
agenda.
_Avoid_: Actividad, recorrido

**Repetición**:
Nuevo recorrido de una actividad ya finalizada.
_Avoid_: Rejugada como término universal

**Sesión programada**:
Combinación recurrente de un día de la semana y una franja dentro de la agenda de una misión.
_Avoid_: Franja aislada, recorrido

**Franja programada**:
Agrupación visual y editable de una franja con sus siete activadores semanales.
_Avoid_: Segunda franja duplicada, selector independiente por sesión

**Perfil de vocabulario**:
Conjunto de etiquetas visibles para adaptar el lenguaje a un tipo de actividad sin cambiar IDs,
relaciones ni historial. Los términos personalizados vacíos usan el perfil genérico.
_Avoid_: Esquema de datos, traducción de identificadores

**Estado de actividad**:
Etapa del ciclo de vida de una actividad o recorrido. Se guarda de forma compatible y su etiqueta
visible depende del perfil de vocabulario (`En curso`, `Jugando`, `Leyendo`, `Cursando`, etc.).
_Avoid_: Estado de misión, etiqueta persistente dependiente del perfil

**Superficie de tarjeta**:
Base visual temática compartida para contenido agrupado: panel, borde, color y transición. Las
features agregan solamente variantes de interacción o estado sobre `CardSurface`.
_Avoid_: Fondo oscuro literal, tarjeta de dominio universal con todo el contenido

**Sesión de demostración**:
Estado temporal que sustituye los datos visibles por un JSON de ejemplo y conserva el primer
respaldo real en una clave local separada. Cambiar de ejemplo no reemplaza ese respaldo; restaurar
lo recupera y conservar la demostración lo descarta mediante confirmación explícita.
_Avoid_: Restauración inicial, importación destructiva implícita
