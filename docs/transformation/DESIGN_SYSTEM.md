# B2 · Sistema visual propuesto

Backlog Quest conserva identidad oscura, violeta como acción, cian para foco y
portadas, con una jerarquía más serena. El diseño trabaja con tokens semánticos,
no colores arbitrarios por feature. [Prototipo](prototype/index.html) es referencia
de composición y tamaños, no código de producción que se deba copiar.

## Tokens (valores iniciales)

| Token          | Oscuro Midnight | Claro   | Uso                                           |
| -------------- | --------------- | ------- | --------------------------------------------- |
| canvas         | #13111D         | #F4F0F9 | fondo base                                    |
| surface        | #1D192A         | #FFFFFF | cards y dialog                                |
| elevated       | #272136         | #EFE9F7 | controles y selección secundaria              |
| border         | #433B57         | #CFC5DF | separación no funcional                       |
| control-border | #7A6C90         | #796989 | límite de controles, ≥3:1 frente a superficie |
| text           | #F5F0FF         | #21182E | texto normal                                  |
| muted          | #B9B0C8         | #5A506A | secundario                                    |
| primary        | #B48CF4         | #6844AC | acción principal y navegación activa          |
| on-primary     | #201431         | #FFFFFF | texto sobre primary                           |
| accent/focus   | #7CE3F1         | #146C86 | foco, selección/acceso contextual             |
| success        | #86E3A6         | #216940 | estado confirmado/terminado                   |
| warning        | #F0D48A         | #815800 | pendiente/revisión                            |
| danger         | #FFA0AA         | #9F2847 | destructivo/error                             |
| neutral        | #B9B0C8         | #5A506A | sin contexto, neutral                         |

Fondos de estados = surface + 8–12% del color semántico; textos del estado con
contraste ≥4.5:1 (3:1 para texto grande únicamente). No usar color solo; texto,
icono/forma y aria-label. Foco 2 px accent con separación 2 px (≥3:1). Border decorativo
no es límite de interacción. Temas adicionales graphite/forest/system/custom
reutilizan roles; validar contrastes y sugerir ajuste, no publicar tema imposible
de usar. CSS variables y componentes reciben roles, no hex locales. No degradados
obligatorios; portada real opcional, placeholder neutro y sin saltos de layout.

## Ritmo y jerarquía

- Base 4 px: 4/8/12/16/20/24/32/40/48. Card padding 12 móvil, 16 desktop; separación
  entre grupos 24; gap interno 8–12; cuerpo max 1200 px centrado.
- Radio controls 12, card 16, sheet top 20, badge pill, portada 8. Iconografía
  lineal 20/24 y stroke visual uniforme; marca monoespaciada, no utilizar mono para
  botones o cifras corrientes excepto tabular nums.
- Tipografía sistema / Inter si disponible local; escala base 16 px cuerpo, 14
  secundario y control, 12 caption/badge (no instrucciones críticas), título página
  clamp 26–32, título sección 20, card 16/18. Line-height 1.4–1.5. Título puede
  crecer sin recorte; overflow-wrap anywhere para palabra extraordinaria. Soportar
  escalas 0.75–2 sin perder controles; layouts degradan a una columna. No usar
  height fija para texto.
- Navegación: header 64 mínimo, bottom nav 64 + safe area; escritorio sidebar
  214–240; tablet sidebar 76–90 o navegación compacta con etiquetas. Preservar foco
  y scroll por vista. Canvas sin scroll horizontal a 320+; a 360/384/412, grid de
  dos columnas de ~155–185 con textos adaptables; <340 o fuente muy grande -> 1.
  Tablet/desktop 2–4 columnas auto-fit con mínimo 220.
- Transiciones 120–180 ms; prefers-reduced-motion y preferencia reducida; sin
  animación de reordenamiento al cargar, ni mover un botón bajo el dedo.
- Controles 44 × 44 px mínimo de target a todas anchuras (label de checkbox/radio
  también), padding 10–14, gap 8 mínimo. Inputs 16px táctil, hint y error 14px.
  No ajustar targets con fontScale. No poner controles bajo bottom nav/footer.
- Dialog/sheet: encabezado con título y cierre, cuerpo scroll, footer persistente
  dentro del viewport; 100dvh en móvil para editor complejo, 85dvh hoja corta.
  Escritorio ancho 520/720 según alcance, max-height 90dvh. Si teclado reduce
  viewport, scroll al campo y footer no lo cubre; safe-area. Confirmación no se
  posiciona como tooltip sobre editor.

## Contrato de componentes

| Componente                   | Variantes y estados                                                                                                                               | No hacer                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Button e IconButton          | primary, secondary, quiet, danger; normal/hover/focus/pressed/busy/disabled; tamaños y radio iguales, icon-only nombre accesible                  | warning por estilo decorativo; primary múltiple sin motivo; icono sin etiqueta, disable secreto               |
| StatusBadge                  | neutral, success, warning, danger, info, texto explícito, no foco ni chevron                                                                      | simular botón, mezclar prioridad con estado, monocromo como única señal                                       |
| PriorityControl              | selector ordinal, zona 44px, face badge + chevron coherente, cuatro niveles Crítica/Alta/Media/Baja, etiquetas personalizadas                     | renderizar solo chip; cambiar color de disponibilidad; truncar prioridad larga sin alternativa                |
| Choice/Segmented             | 2–3 opciones excluyentes, aria-pressed/radio, wrap si texto largo                                                                                 | desplegar un falso botón principal por cada opción                                                            |
| Field + EntityPicker         | label, required/optional, hint, error, buscador/crear contextual, estados loading/vacío/desconocido/no aplica; native select si conjunto corto    | placeholder como label; seleccionar primer ID por defecto; perder draft si alta contextual                    |
| Checkbox/Switch              | control y label click target; selección vs ajuste persistente; estado mixto de seleccionar resultados                                             | fila entera interactiva con checkbox anidado en otro botón; ocultar marca                                     |
| Card / Row                   | superficie de apertura separada de acciones; grid de filas de composición consistente; título/tamaño flexible; cover 16:9/thumbnail               | dos botones Abrir/gestionar; conteos de ceros ruidosos; botón padre con botón hijo                            |
| Toolbar / SelectionBar       | una acción primaria por intención, buscar, filtros, toggle vista, Seleccionar sólo contextual; contador de resultados y alcance                   | una fila imposible de envolver en 360, ocultar acción primaria fuera de viewport, selección de página ambigua |
| Editor / Dialog / Sheet      | título y descripción útil, contenido scrollable, footer Cancelar/Guardar/error, foco restaurado, autosubmit solo control inline reversible        | sticky header con margen negativo, abrir 3 modales, cerrar antes de persistir                                 |
| Confirmation / ImpactPreview | intención, origen/destino, refs agrupadas, conflictos, tratamiento, confirmar y recuperación                                                      | confirmación genérica o trasladar historia implícitamente                                                     |
| Feedback                     | inline field error + status de operación, toast con deshacer si aplicable, error persistente, loading y skeleton; empty distingue filtro de vacío | toast único para bloqueo, depender de hover, mensajes repetidos                                               |
| Nav / SpacePicker            | 4–5 destinos con texto, un activo, selector visible, back contextual, skip link                                                                   | navegación duplicada, esconder espacio, version badge en cada header                                          |

Grid Biblioteca: título/origen forman contenido principal, badge de estado en
fila fija, prioridad en fila propia alineada al pie. Sin «Gestionar partidas»:
abrir detalle desde portada+título. Si usuario entra selección, checkbox separado.
Grid y lista implementan mapeo mismo, no dos controladores. Para Lista normal:
posición/título, resumen contexto, prioridad + menú de acciones; orden/pin y
asignación no compiten con prioridad. En revisión se exponen controles y
selección, versión 1-col móvil, columnas en escritorio. En detalle, secciones
opcionales y acciones contextuales en vez de pestañas de un formulario global.

## Estados accesibles y QA

- WCAG objetivo AA con contraste automático + revisión humana, foco visible, nombres
  accesibles, orden DOM coherente, aria-live cortés para estados y alert para error.
  No afirmar conformidad completa por cálculo. Tab/Escape/Back, no trap fuera
  del diálogo, foco al primer error/restauración, scroll con teclado y lector.
- Test 360×800, 384×854, 412×915, 768×1024, 1280×900; claro/oscuro, título de 80+
  caracteres, sin portada, sin datos, prioridad personalizada, error/incompatibilidad,
  borrador/confirmación y zoom/ajuste de texto. No overflow, objetivos mínimos.
- Identidad no se expresa solo con color; pin tiene etiqueta de orden, prioridad
  tiene palabra y chevron, estado no interactivo. Tarjetas tienen una acción de
  abrir. En B3 se crean primitives independientes de dominio, probar variantes,
  temas y estados; B4/B5 consumen componentes, no excepciones por feature.

El [informe de verificación](prototype/VERIFICATION.md) registra qué escenarios
del prototipo fueron comprobados. No es aceptación de runtime ni prueba física.
