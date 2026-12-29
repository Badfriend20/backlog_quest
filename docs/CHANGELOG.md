# Changelog

## 5.0.6 — Agregar ejecución anterior

- El detalle de Biblioteca incorpora Agregar ejecución anterior junto a Ejecuciones. Abre directamente el formulario de un hecho pasado con estado Terminada, ámbito, contexto y fechas opcionales.
- Si existen terminaciones agregadas sin ejecución individual, se puede utilizar el crédito existente del juego, de la parte o ambos si corresponden al mismo hecho. Se transfiere el crédito de forma atómica, sin duplicar las cifras; también se puede registrar una ejecución no contabilizada.
- El formulario de registro pasado existente ofrece la misma opción. No se inventan fechas ni sesiones ni se alteran ejecuciones abiertas o planificación; contrato v6 sin cambios.

## 5.0.5 — Portadas en Plan

- Plan → En curso, Historial (incluidos créditos históricos) y Agenda reutilizan ActivityCardBase y la portada de la actividad; mantienen contexto, prioridad donde corresponde, fechas, filtros y acciones.
- Agenda muestra franja y horario junto a la portada y una acción para abrir la ejecución. No modifica Biblioteca, modelo ni datos.
- El smoke test de Pages espera un controlador activo mediante recarga y, si es necesario, una navegación nueva dentro del mismo contexto; conserva recarga offline, rutas lazy y comparación exacta del respaldo. Añade diagnóstico de scope/estado en caso de error; sin cambios en el service worker de producción.

## 5.0.4 — Tarjeta de actividad transversal

- ActivityCardBase es la fuente visual común en Inicio → Continuar (también planificadas), Próximos y Lista → Manual/Sugerida/Revisión.
- Reutiliza identidad, portada, superficie, controles y disposición de acciones mediante slots; mantiene posición, intención, arrastre, selección, asignación y comandos de cada modo.
- Biblioteca y Plan no cambian; datos, esquema y reglas de recomendación intactos.

## 5.0.3 — Portada lateral en Próximos y Sugerida

- Se reutiliza ActivityIdentity en SuggestedCard: portada vertical, título, contexto y prioridad; motivos y movimientos desplegables.
- Acción principal a ancho completo; Ver detalle y Aplazar a partes iguales. Aplica en Inicio → Próximos y Lista → Sugerida, sin cambiar Lista manual, datos ni lógica de recomendación.

## 5.0.2 — Portada lateral integrada en Continuar (propuesta B)

- Portada vertical más grande a la izquierda; título, estado y prioridad agrupados a la derecha. Botón Continuar a ancho completo debajo.
- En pantallas muy estrechas o con texto ampliado, prioridad recupera el ancho completo; se conservan los controles existentes, datos y otras vistas.

## 5.0.1 — Portada en Continuar (propuesta A)

- Inicio → Continuar presenta portada a la izquierda y título/estado a la derecha; prioridad y acción de continuación conservan ancho y lógica.
- ActivityIdentity y ActivityCover reutilizables, con espacio reservado, placeholder, carga diferida y fallback cuando falla una imagen. Se usan las portadas existentes, sin descargar ni almacenar nuevas imágenes automáticamente.
- Conserva visibilidad de actividades privadas, datos y contrato JSON v6. Biblioteca, Próximos, Plan, Hoy, Historial y catálogos sin cambios; la extensión de la identidad a esas vistas queda pendiente de la revisión visual de Alberto.

## 5.0.0 — Reconstrucción y contrato de datos v6

- Runtime independiente, identidad física de recursos/entornos, accesos, partes, ejecuciones y crédito histórico canónicos.
- Biblioteca, lista, rotación, agenda, perfiles y presets, espacios locales, importación/exportación completa y PWA.
- IndexedDB local, transacciones y backup, actualización manual protegida; respaldo anterior convertido por separado, sin migración automática.
- Núcleo verificado en CI; simulador, temporizador, gráficas/CSV/ICS, temas avanzados y portabilidad parcial quedan aplazados. Aceptación física previa no disponible por acuerdo.
- Publicada y comprobada en GitHub Pages el 29-12-2026: 29 archivos por SHA-256, Chromium con SW activo, recarga offline y exportación sintética exacta. [B6_RELEASE](transformation/B6_RELEASE.md) y [PROGRESS](transformation/PROGRESS.md) registran el corte y rollback.

## 4.0.6 — Fijar y liberar posiciones de Lista

- El número de posición manual se convierte en el control para fijar o liberar el puesto actual. Al fijarlo muestra «FIJO · n» en el área de movimiento, sin duplicar el distintivo junto a la prioridad.
- Guardado inmediato y Deshacer; registra fijación/liberación en actividad reciente. No modifica el orden actual, prioridades, asignaciones, recorridos ni esquema v5.

## 4.0.5 — Prioridad rápida de uso de dispositivos

- Edita la prioridad de uso desde la píldora de cada tarjeta de Dispositivos, con guardado inmediato y Deshacer.
- La rotación recalcula el aporte del recurso sin cambiar prioridades de actividades, asignaciones, orden, disponibilidad ni historial. Se conserva la fórmula y el esquema v5.

## 4.0.4 — Revisión de Lista y asignación de dispositivos

- Organizar permite revisar todos los resultados por posición, nombre, prioridad o dispositivo asignado, con filtro de asignación y edición por grupos de prioridad y dispositivo.
- Cada actividad de Lista permite asignar un dispositivo y, opcionalmente, una copia, o devolverla a rotación automática. Un vínculo nuevo exige confirmación individual. Los cambios por grupos utilizan solo vínculos existentes.
- La asignación fija restringe las combinaciones de la recomendación, sin cambiar partidas existentes ni el orden manual. Se conserva el documento v5; no se requiere reimportación.

## 4.0.3 — Consistencia visual de prioridad y estado

- Píldora de prioridad con la misma altura y los mismos tokens de estado; área pulsable independiente de 44 px y chevron compacto.
- Alineación estable de ambos indicadores en la Biblioteca, incluso cuando cambian los valores.
- El mismo selector se mantiene en Misiones, Próximos y Lista; no se altera la prioridad, la lógica de rotación ni el esquema v5.

## 4.0.2 — Prioridad rápida y rotación de dispositivos

- Editar prioridad con el control de Misiones desde Próximos y Lista sugerida; el orden manual conserva el suyo.
- Evaluar combinaciones de copias y dispositivos compatibles, favorecer recursos rezagados con inicios, transferencias y cierres registrados, y mostrar el último uso conocido. Penalizar repeticiones a lo largo de toda la ventana para diversificar.
- Abrir Activar con la combinación recomendada, sin reescribir las preferencias. Los filtros y el simulador usan las mismas combinaciones.
- Mantener el documento v5; no requiere reimportación.

## 4.0.1 — Corregir dispositivos y dar feedback al guardar

- Desde la partida, seleccionar cualquier dispositivo activo y resolver la relación con otra copia compatible o vincularla explícitamente sin salir del editor.
- Distinguir corrección del dato de un cambio real de contexto; conservar identidad, fechas y agenda sin inventar historial.
- Mostrar junto a Guardar cada motivo que impide continuar, incluyendo agenda y continuidad. Aclarar también el guardado de copias en el editor de actividad.
- Pruebas interactivas de corrección, vínculo transaccional y continuidad explícita. El esquema v5 no cambia.

## 4.0.0 — Refactorización de creación y corte al esquema v5

- Documento único v5 con accesos, recorridos, resultados, agenda y progreso canónicos, sin captura de legado ni migración automática.
- Claves de espacio, importaciones, exportaciones parciales, paquetes, ejemplos y pruebas en el nuevo formato.
- Eliminados escritores y lectores transitorios, historial y misiones como proyecciones de recorrido.
- Respaldo real convertido por separado y auditado en privado; no se incluye en este repositorio.
- Corrección de excepciones de agenda, conservación del historial al cerrar una misión programada y densidad móvil.
- Estado de validación y publicación: [seguimiento](CREATION_PROGRESS.md).

## Refactorización de creación (rama, sin desplegar) — bloque 4

- Nuevo espacio vacío e independiente con perfil, catálogos y ajustes de reutilización opt-in.
- Duplicado completo explícito e identidades nuevas; cabecera con acceso a espacios.
- Documento de espacio v4 único, ejecuciones sin espejos y paquete de espacios v2; la conversión puntual queda en el bloque 5.

## En desarrollo — refactorización de creación, bloque 2 (24-12-2026)

- Alta mínima sin contenido artificial, acciones contextuales de copias y contenidos, altas inline y agregado rápido reutilizando el mismo editor.
- Transacción de creación sobre el núcleo objetivo: catálogos en borrador, cancelación sin efectos parciales, guardado persistente y deshacer único.
- Pruebas del flujo con React y documentación del inventario de corte. Todavía en rama independiente, sin migrar ni publicar.

## En desarrollo — refactorización de creación, bloque 1 (24-12-2026)

- Núcleo objetivo con actividad mínima, accesos/contenidos opcionales, recorridos canónicos, misiones derivadas, agenda opcional, historial y comprobación de invariantes.
- Diagnóstico de transición de datos existentes y pruebas en perfiles de ejemplo.
- Documentados el contrato y el seguimiento en la rama independiente; todavía sin cambio de UI ni de esquema persistente publicado.

## 3.0.0 — Política de evolución del 24 de diciembre de 2026

- Se acepta la evolución sin obligación de compatibilidad retroactiva de contratos y formatos.
  Se revisa el plan de creación para evaluar simplificaciones del modelo antes de la UX.
  Se conserva la protección de información personal. Sin cambios de ejecución.

## 3.0.0 — Auditoría de creación del 23 de diciembre de 2026

- Documentación del modelo y los flujos actuales de creación, diagnóstico de autonomía y plan
  de mejora por fases con casos de aceptación. Sin cambios al comportamiento de la aplicación.

## 3.0.0 — Mantenimiento del 8 de diciembre de 2026

- Misiones: limpia referencias de calendario al retirar reglas y repara referencias históricas huérfanas al normalizar; evita reutilizar reglas ajenas al reactivar.
- Dispositivos: mejora espaciado, metadatos y botones; distingue misiones activas de juegos vinculados.
- Biblioteca: portadas HTTPS y raster Base64; edición con vista previa y manejo de errores.
- Configuración: espaciado compartido de tarjetas, separación de respaldos y formularios internos.
- Configuración: índice agrupado y buscable, detalle con regreso, actualizaciones alineadas y herramientas avanzadas separadas.
- Plan: calendario mensual único, detalle diario y excepciones contextuales; se retiran vistas y gestor de misiones duplicados.
- Biblioteca: selector de vista en AppTopbar, edición múltiple en Acciones y retiro de colecciones inteligentes sin borrar datos históricos.
- Cabecera de Biblioteca: búsqueda local bajo demanda, distribución por iconos y consulta activa visible.
- Biblioteca refinada: catálogo primero, cuadrícula móvil, filtros compartidos y colecciones y edición múltiple bajo demanda.
- Simulador de rotación: pesos compactos, ayuda por factor y comparación visual de rankings.
  Se eliminan fecha y filtros temporales para comparar los pesos en iguales condiciones.
  Los pesos se pueden contraer sin perder los ajustes.
- Lista: selector Sugerida/Manual en la cabecera, sin Ambas; ayuda y búsqueda local bajo demanda.
- Barra superior unificada: estilos en AppTopbar y distribución compacta compartida.
- Lista refinada: resultados prioritarios, búsqueda compacta, herramientas bajo demanda y tarjetas más claras.
- Personalizar Inicio integrado en la barra responsive: una fila desde 384 px, dos por debajo.
- Inicio refinado: métricas, misiones, metas, sugerencias, recursos y actividad reciente.
- Desplegables explícitos y animados para personalizar Inicio, puntuación y plantillas de misión.

- Configuración compacta con categorías legibles y acciones rápidas identificadas mediante texto.
- Controles compartidos con estados de interacción más sobrios y transiciones; reordenamiento
  animado de lista, sugerencias y contenidos, respetando movimiento reducido.

- Plan prioriza el calendario: selector segmentado, navegación compacta de periodo, carga
  estimada en el encabezado y acceso plegable a misiones, excepciones y ayuda.
- La vista mensual comparte la barra de navegación y conserva las acciones de exportación ICS.

## 3.0.0

### Renovación funcional y visual

- Navegación inferior móvil y lateral de escritorio, búsqueda global, historial de navegación,
  detalle independiente, accesibilidad de modales y protección de borradores.
- Colección con portadas locales, favoritos, archivo, duplicación, plantillas, edición masiva,
  filtros avanzados y colecciones inteligentes.
- Compatibilidad explícita entre canales y recursos, rotación ponderada configurable, simulación,
  reordenamiento por grupos y arrastre, agenda con excepciones y exportación ICS.
- Historial filtrado, estadísticas por periodo, CSV seguro, temas guardados y modo automático.
- Objetivos por actividad y periodo, campos tipados, progreso cuantificable, sesiones reales y
  temporizador limitado a la sesión del navegador.
- Espacios independientes con duplicación, archivo, restauración, vaciado protegido y respaldo
  conjunto; importación selectiva, fusión por campo y archivos parciales identificados.

### Compatibilidad y calidad

- Se conserva `schemaVersion: 2`, la clave histórica del espacio principal y las relaciones
  existentes; las extensiones son opcionales. No se recupera soporte para el esquema 1.
- Protección contra escrituras obsoletas, respaldos anteriores, recuperación y validación de
  referencias. Exportación de espacios guardados sin forzar otra escritura.
- PWA con actualización explícita, modo offline tras la primera carga y navegación responsiva.
- 209 pruebas unitarias aprobadas y aceptación Chromium de fases 0–8; auditoría privada del
  migrador sin errores ni nuevas advertencias en los dos respaldos examinados.
- La aceptación en Android físico se realiza después de publicar en GitHub Pages.

### Cambios acumulados desde agosto de 2026

- Las relaciones reservan Eliminar para el modo edición y mantienen confirmación antes del borrado.
- Las cards de misión priorizan Terminar, Aplazar y Editar misión; Editar actividad pasa al menú
  contextual, que ahora usa exclusivamente tokens temáticos.
- Lista y Contenidos comparten controles Subir/Bajar accesibles con targets táctiles de 34 píxeles.
- Colección, cards de misión y Orden manual permiten cambiar la prioridad general de una actividad
  desde un chip accesible, con opciones del catálogo, persistencia y Deshacer.
- Las cards de Colección separan encabezado, contenido abrible y acción de activación para evitar
  controles interactivos anidados.
- Camino sugerido y Rotación sugerida permiten mover una recomendación a mitad, a dos tercios o al
  final del orden manual sin activar una misión, respetando pins y Deshacer.
- Recursos elimina `currentRole`; las notas conservan contexto manual y Balance deriva el uso actual
  de las misiones activas.
- La importación deja de aceptar respaldos con `schemaVersion: 1` y conserva únicamente la
  normalización del formato actual con `schemaVersion: 2`.
- Portabilidad simplifica sus etiquetas visibles a **Exportar JSON** e **Importar JSON**.

## 2.6.0 — 2026-07-29

### Modelo neutral y vocabulario

- El kernel compartido adopta `QuestData`, `Activity`, `ActivityVariant`, `ActivityContent`,
  `Journey`, `Resource` y `Channel` como lenguaje canónico, sin cambiar las claves históricas del
  JSON v2.
- Configuración incorpora perfiles de vocabulario para actividades genéricas, videojuegos,
  lectura, aprendizaje y proyectos, además de un perfil personalizado con valores genéricos de
  respaldo.
- Los estados de actividad y recorrido conservan valores estables, pero presentan etiquetas
  acordes al perfil activo, como `Jugando`, `Leyendo`, `Cursando` o `En ejecución`.
- Navegación, encabezados, métricas, formularios y mensajes dejan de asumir que toda actividad es
  un videojuego.

### Catálogos y compatibilidad histórica

- Formas de acceso y canales reutilizan un mismo módulo de catálogo editable con políticas de
  eliminación específicas.
- Eliminar una forma de acceso no reescribe modalidades ni historiales existentes; la opción deja
  de ofrecerse para relaciones nuevas y los formularios usan `Por definir` si el catálogo queda
  vacío.
- Los respaldos v1 y v2 continúan importándose mediante el adaptador de migración, y el JSON inicial
  v2 incluye preferencias y catálogos compatibles con los nuevos valores genéricos.

### Temas y componentes compartidos

- La composición monta `ThemeProvider` de `styled-components` y centraliza colores de fondo,
  contenedor, barra lateral, paneles, texto, bordes y estados.
- `CardSurface` y sus variantes seleccionables sustituyen superficies y degradados duplicados en
  Inicio, Colección, Misiones, Recursos y Configuración.
- Se corrige el contraste del texto en Historial y Configuración para el tema Claro.

### Interfaz y PWA

- Historial usa el color de texto temático en todas sus celdas y conserva contraste en Claro.
- Configuración incorpora seis JSON de ejemplo con 15 actividades cada uno y una sesión de
  demostración persistente, reversible y separada de los datos reales.
- La sección de datos de ejemplo explica la diferencia entre probar temporalmente y descargar un
  JSON sin modificar los datos actuales.
- Los JSON de demostración forman parte del precache offline.
- Temas, vocabulario y franjas comparten la misma superficie de selección derivada de
  `CardSurface`.
- El selector nativo de archivos permanece oculto y la importación se abre desde el botón propio.
- Las actualizaciones del service worker quedan en espera hasta que el usuario pulse **Actualizar**.

### Calidad y documentación

- La validación detecta secuencias de texto posiblemente mal codificadas antes de ejecutar pruebas
  y build.
- Se amplían las pruebas de vocabulario, migración, sesiones de demostración, temas, contraste y
  primitivas compartidas.
- El lenguaje del dominio, arquitectura, datos, estilos, offline y especificación funcional
  documentan el modelo neutral y su compatibilidad con respaldos existentes.
- El `README.md` raíz concentra instalación, comandos y navegación documental.
- Temas se integra en la arquitectura de estilos y se eliminan guías históricas duplicadas.
- La especificación funcional contiene únicamente comportamiento implementado.

## 2.5.0 — 2026-07-27

### Styled components y sistema compartido

- `GlobalStyles` queda limitado a tokens, reset y elementos HTML base.
- Los scopes de feature son wrappers renderizados; ya no se inyectan hojas globales por feature.
- Modal, botones, tooltips, chips, tarjetas, rejillas, formularios, acciones y resúmenes usan
  `styled.tag`, `styled(Component)`, transient props y fragmentos `css`.
- Los patrones usados entre features se concentran en `shared/ui/atoms`, `layout` y `organisms`.
- La arquitectura rechaza `createGlobalStyle` fuera del reset y variantes de botón por clase.
- Se documenta un umbral objetivo de prop drilling que obliga a adoptar un gestor de estado.

## 2.4.0 — 2026-07-27

### Agenda flexible

- Cada misión admite cero o varias sesiones recurrentes, definidas por día y franja.
- Una misma misión puede programarse en franjas diferentes durante la semana y repetir más de una franja el mismo día.
- Plan muestra la franja correspondiente a cada sesión, no una franja global de la misión.
- Los conflictos se detectan únicamente cuando dos misiones coinciden en día y franja.
- Los respaldos con `weekdays` se migran automáticamente a `sessions` usando la franja preferida que ya tenía la misión.
- La edición vuelve a usar activadores `L M X J V S D`, agrupados dentro de cada franja única; se pueden agregar hasta cuatro franjas sin combinaciones duplicadas.

### Sistema de diseño y arquitectura

- `Button` vive en `shared/ui` como átomo reutilizable con variantes `primary`, `ghost`, `danger`, `warning` y `text`.
- Inicio, Misiones, Contenidos y la composición principal consumen el mismo botón tipado.
- La lógica recurrente de sesiones, conflictos y etiquetas se concentra en `shared/kernel/schedule.ts`.
- Se agregaron pruebas de migración, persistencia y generación de calendarios multirranja.
- Una fachada de comandos concentra persistencia, deshacer, avisos, importación y restauración fuera de `BacklogQuestApp`.
- `useGameEditor` compone controladores separados para Contenidos, Copias y Partidas sin cambiar la interfaz consumida por el modal.

## 2.3.0 — 2026-07-26

### Datos iniciales y presentación

- Estado inicial anónimo, sin juegos, lista, misiones, dispositivos, actividad ni presets personales.
- Eliminado `meta.owner`; los respaldos anteriores siguen importándose y el campo se descarta al normalizar.
- Pruebas de dominio desacopladas del JSON inicial mediante datos sintéticos.
- “Tarjetas compactas” se aclara como una vista de menor espaciado que no oculta información.
- Biblioteca incorpora orden independiente de Lista: pendientes primero, alfabético, prioridad o actividad reciente.
- Las partidas pueden eliminarse aunque estén vinculadas; las misiones permanecen desacopladas y muestran una alerta.
- Las copias pueden eliminarse aunque estén vinculadas; misiones, partidas y Lista limpian la referencia sin perder historial.
- Inicio y Plan distinguen misiones activas `Sin copia` y `Sin partida`.
- Las alertas de relaciones abren directamente el formulario de alta y vinculan el registro al guardarlo.
- Crear partidas requiere una copia disponible, sin volver a bloquear la eliminación posterior.
- General administra un catálogo ordenable de contenidos; misiones y partidas seleccionan sus elementos por ID.
- Eliminar contenido desacopla las relaciones sin perder sus snapshots históricos; las misiones afectadas muestran `Sin contenido`.
- Crear partidas requiere además un contenido disponible.
- Editar misión queda visible en la tarjeta y permite corregir contenido sin abandonar.
- Cerrar una misión sin partida crea y vincula el historial faltante.

### Arquitectura visual

- Migración del runtime de estilos a `styled-components`.
- Eliminación de hojas `.css` cargadas por el punto de entrada.
- Tokens, reset y reglas transversales montados como un componente de estilo tipado.
- Documentación de propiedad, colocación y reutilización de estilos.
- Conservación de temas, comportamiento responsivo y generación PWA.

## 2.2.1 — 2026-07-22

### Corregido

- Administración de dispositivos migrada desde Configuración a la vista Dispositivos, con formulario individual para alta y edición desde cada tarjeta.
- Eliminación de dispositivos bloqueada mientras existan referencias, sin cambiar IDs ni el formato persistido.
- Copias compactas con formulario bajo demanda y nuevas copias abiertas al inicio de la lista.
- Eliminación de prioridad de plataforma y del porcentaje global de progreso.
- Progreso entre copias renombrado, aclarado con tooltip y normalizado mediante estados estables.
- Separadas plataformas, propiedades y dispositivos como conceptos independientes.
- Nueva configuración persistente de plataformas con altas, renombres, activación, eliminación segura y fusión por nombre.
- Migración de bibliotecas heredadas que incluían la propiedad dentro del nombre, sin reglas ligadas a marcas concretas.
- Copias y agregado rápido ahora referencian plataformas mediante IDs estables.
- Restaurada la visibilidad global de Agregado rápido en respaldos sin `quickCopyPresetsReady`.
- Reconstrucción de presets desde todas las copias cuando la colección está ausente o vacía.
- Deduplicación normalizada y prioridad de la configuración más reciente.
- Etiquetas genéricas para propiedad propia, no repetición e inclusión dinámica de otras propiedades.
- Conservación de notas al generar presets desde copias.
- Restaurados prioridad de plataforma y notas en la configuración rápida personalizada.
- Contraste de inputs, selects, textareas y controles nativos en el tema Claro.
- Agregado rápido muestra todas las combinaciones en ancho completo y mantiene primero la más reciente.
- Los presets crean copias sin preseleccionar dispositivos.
- Nueva configuración desopinionada de propiedades: ocultar o definir una etiqueta de hasta 24 caracteres.

### Arquitectura y calidad

- Generación, manifiesto y registro PWA centralizados en `vite-plugin-pwa`; eliminados el registro React y el generador Workbox manuales.
- ESLint ahora ejecuta el perfil estricto de `eslint-plugin-jsx-a11y` y `prefer-tag-over-role` sobre todos los componentes TSX.
- Corregidos elementos ARIA sustituibles por HTML semántico, asociaciones de labels y navegación por teclado de tooltips.
- Selectores puros para presets globales y claves existentes.
- Separación entre el valor funcional de propiedad y sus reglas de presentación.
- Eliminado el árbol legacy duplicado de `src/`; el único punto de entrada es `src/app/composition/main.tsx`.
- Pruebas Vitest de agregado rápido, temas, migración y acciones de misión.
- Documentación técnica y funcional en `docs/`.
- Eliminación de barrels y directorios vacíos.

## 2.2.0

- Agregado rápido se genera desde combinaciones únicas de plataforma y propiedad, priorizando las
  utilizadas más recientemente.
- Copias, partidas, misiones y Lista incorporan referencias estables a dispositivos.
- Los respaldos mantienen `schemaVersion: 2` y se normalizan de forma retrocompatible.
