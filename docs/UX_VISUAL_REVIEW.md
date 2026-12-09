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

## Siguientes pantallas (no iniciar sin solicitud)

- [ ] Lista
- [ ] Biblioteca
- [ ] Detalle de actividad
- [ ] Plan
- [ ] Historial
- [ ] Recursos
- [ ] Configuración
- [ ] Modales y formularios restantes
- [ ] Revisión de cohesión final
