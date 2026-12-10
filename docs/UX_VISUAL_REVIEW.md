# Refinamiento visual de Backlog Quest

Trabajar una pantalla a la vez, con prioridad móvil y validación en escritorio/tablet.
Evaluar internamente alternativas por claridad, densidad, accesibilidad, coherencia y facilidad
de uso. Implementar la mejor alternativa, sin pedir al usuario que elija propuestas equivalentes.
Publicar cada entrega validada en main y GitHub Pages, según CONTEXT.md.

## Inicio — primera entrega

Hallazgos de capturas Android del usuario: jerarquía débil, controles desplegables casi
indistinguibles de texto, tarjetas métricas muy decoradas, acciones ambiguas de tres puntos,
encabezados altos y tarjetas de misión con contenido antes del título.

Cambios implementados:

- Cabecera de Inicio compacta, manteniendo búsqueda, acciones y alta.
- Disclosure reutilizable: fila completa, chevron derecho rotatorio, foco, estado nativo
  expandido, animación breve compatible con movimiento reducido. Aplicado a personalización,
  puntuación de recomendaciones y plantillas del modal de activación.
- Personalización con interruptores y contador de módulos visibles.
- Indicadores con iconos, cifras destacadas, barra de avance real del catálogo y cuadrícula
  estable de dos columnas en móvil. Se conservan datos y cálculos previos.
- Misiones con nombre primero, prioridad, contexto y acciones visibles; sin decoración pesada.
- Sugerencias con posición, explicación, puntuación claramente desplegable y botón Mover.
- Encabezados compactos, metas, recursos y bitácora refinados; estados vacíos y módulos
  ocultos sin dejar columnas vacías.
- Prueba Chromium de apertura/cierre, persistencia de módulos, puntuación desplegada,
  accesibilidad y métricas dentro de la primera pantalla en móvil.

La revisión física de la entrega corresponde al usuario en Pages. No se modifican contratos
JSON, reglas de rotación ni persistencia.

### Ajuste de toolbar solicitado tras revisar Inicio

Personalizar se integra en la barra de acciones y abre un panel inferior con los mismos
interruptores y contador. La barra usa una fila desde 384 px CSS (referencia de la captura del
S22 Ultra) y dos filas por debajo, con objetivos táctiles de 44 px. No depende del modelo de
teléfono ni cambia las preferencias guardadas.

## Lista — segunda entrega

La captura de Android muestra controles e instrucciones que consumen la primera pantalla sin
mostrar actividades. Se mantiene la elección entre Sugerida y Manual, y se priorizan
resultados, búsqueda y filtros.

- Selector contextual en la cuarta posición de la cabecera con icono informativo y ayuda integrada;
  sin Ambas. Cambiar entre Sugerida y Manual actualiza la selección sin cerrar el panel, que se
  cierra explícitamente con Listo, la X o Atrás.
- Ayuda, simulación y organización múltiple en paneles accesibles bajo demanda.
- Búsqueda global para abrir fichas; búsqueda local dentro de Filtros, compartida entre vistas.
- Filtros principales en dos columnas (una en pantallas menores de 340 px); una etiqueta única.
  Dependencias, fechas y visibilidad bajo un desplegable con contador de filtros avanzados.
  Acciones de limpiar y ver resultados accesibles al desplazarse. Conserva todos los criterios.
- Simulador: pesos desplegables (contraídos inicialmente), en dos columnas, con ayuda táctil
  contextual y contador de multiplicadores modificados sin guardar. Contraer conserva valores
  y resultados. Se retiran
  la fecha y los filtros temporales: ambos rankings usan los filtros de Lista y la misma fecha
  de referencia capturada al abrir. Ranking unificado con posiciones, puntuaciones, cambios,
  entradas y salidas; acciones de guardado accesibles. No se altera la fórmula de rotación.
- Contador de resultados y consulta activa visibles, sin duplicar cajas de búsqueda.
- Encabezados con acciones y cantidades; tarjetas manuales con título primero, controles de
  orden y activación agrupados; sugerencias con puntuación desplegable y Mover explícito.
- Animación de aparición, menús y reordenamiento, respetando movimiento reducido.
- Validación específica en 360, 384 y 412 px; primera actividad antes de 360 px, sin
  desbordamiento horizontal. Se conservan filtros, privacidad, orden, reglas y persistencia.

### Barra superior compartida

Inicio, Lista, Biblioteca y Plan utilizan el mismo AppTopbar y la misma distribución compacta.
Los estilos se concentran en AppTopbar; se eliminan las reglas duplicadas y específicas por
vista de BacklogStyles. La cuarta posición es una acción contextual reutilizable: Personalizar en Inicio y el selector
Sugerida/Manual en Lista.
Las pantallas restantes conservan sus etiquetas y acciones, con el mismo layout base.

## Biblioteca — tercera entrega

- Búsqueda local visible para explorar el catálogo, con filtros compactos compartidos con Lista;
  la lupa global sigue abriendo fichas directamente.
- Colecciones inteligentes en un panel bajo demanda, con administración desplegable.
- Selector de distribución junto al acceso a colecciones, contador y edición múltiple compactos.
- Cuadrícula de dos columnas desde 384 px en móvil; lista de una columna con contexto adicional.
  Portadas existentes, títulos y métricas legibles; no se inventan imágenes ni se ocultan acciones.
- Edición múltiple separa selección y aplicación de cambios; conserva privacidad y deshacer.
- Se mantiene la paginación, persistencia y semántica de filtros y colecciones.
- Validación específica en 360, 384, 412 y 1280 px, incluyendo paneles y ambas distribuciones.

### Ajuste de cabecera de Biblioteca

- Búsqueda local dentro de Filtros, como en Lista; la consulta activa permanece junto al contador.
- Filtros, Colecciones y distribución en una barra flexible. Cuadrícula y Lista usan iconos
  con nombre accesible, estado seleccionado y objetivos táctiles de 44 px.
- Se mantienen las acciones de edición múltiple y la lupa global.
- Pruebas de humo adaptadas al panel de búsqueda; pendiente comprobar CI y revisión física.

### Biblioteca: simplificación funcional

- Cuadrícula/Lista utiliza la cuarta posición contextual del mismo AppTopbar de Inicio y Lista.
- Una sola fila de resultados y filtros; la edición múltiple se inicia desde Acciones y conserva
  selección, cancelación, cambios y deshacer.
- Se retira la interfaz de colecciones inteligentes y su código exclusivo. Los respaldos anteriores
  conservan sus colecciones como datos de compatibilidad, sin aplicarlas al catálogo.
- Se mantienen búsqueda, filtros, orden, paginación, privacidad y tarjetas. No se modifican portadas.

## Plan — calendario como vista principal

- Una única vista mensual con fechas seleccionables, número de sesiones por día y detalle del día.
- Hoy ocupa la acción contextual de AppTopbar. Navegación mensual y exportación del mes accesibles.
- Carga estimada expresada en horas y minutos; fechas pasadas no reconstruidas.
- Las excepciones se editan en el día seleccionado, sin saltos ni paneles duplicados.
- Se retiran las vistas semanal/agenda y el gestor duplicado de misiones. Inicio sigue siendo
  el lugar para editar, terminar y organizar misiones, incluidas las que no tienen agenda.
- Se conservan reglas, excepciones, exportación ICS de fechas futuras y privacidad.
- Pruebas de navegador en 360, 384, 412 y 1280 px.

## Configuración — índice por propósito

- Se retira Todas y la cuadrícula de formularios simultáneos. El índice agrupa accesos directos
  a cada ajuste, con buscador integrado y descripciones; el detalle tiene regreso visible y
  participa en el historial del navegador.
- Actualizaciones usa SettingsCard, botón alineado, estado de comprobación y bloqueo de doble clic.
  La instalación de la nueva versión sigue dependiendo del aviso PWA explícito.
- Datos, recuperación y restablecimiento están separados; se conservan confirmaciones y respaldos.
- Se retira Semanas visibles de la interfaz: Plan ahora muestra el mes. Se conserva el campo
  histórico para compatibilidad de datos.
- Se conserva el AppTopbar común y el acceso a los ajustes sin modificar el esquema.

### Pulido de tarjetas de configuración

- Ritmo vertical común, controles sin desbordamiento y grupos separados en Portabilidad.
- Espacios, temas guardados, objetivos y recuperación reutilizan bloques internos.
- Comprobación de los 16 apartados en cuatro resoluciones, sin tocar datos ni esquema.

## Siguientes pantallas (no iniciar sin solicitud)

- [ ] Detalle de actividad
- [ ] Historial
- [ ] Recursos
- [ ] Modales y formularios restantes
- [ ] Revisión de cohesión final
