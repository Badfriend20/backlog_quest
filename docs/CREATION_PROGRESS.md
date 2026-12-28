# Seguimiento de la refactorización de creación

**Rama de trabajo histórica:** `refactor/creation-domain`. **Base anterior:** `ea8094e7`.
**Versión publicada y verificada:** 4.0.6, documento de espacio v5 (corte original 4.0.0). Este checkpoint acompaña el corte
a main; la rama de refactorización no es un fork permanente.

| Bloque                                  | Estado                       | Alcance                                                                                                       |
| --------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1. Modelo y relaciones                  | Implementado                 | Modelo canónico, comandos, proyecciones, invariantes, diagnóstico de transición                               |
| 2. Creación de actividades y relaciones | Implementado                 | Definir frontera persistente, altas contextualizadas y borrador transaccional; integrar operaciones de modelo |
| 3. Partidas y misiones                  | Flujo implementado           | Nueva/continuar/registrar, proyecciones y planificación; documento de ejecuciones, retiro/restauración        |
| 4. Espacios                             | Flujo implementado           | Inicio limpio, catálogos selectivos, duplicación intencional, vocabulario                                     |
| 5. Verificación y corte                 | Completado; Pages verificado | Conversión puntual del JSON real, revisión Chromium móvil/escritorio, import/export, main y Pages             |

## Fijar y liberar posiciones de Lista — 27-12-2026 (4.0.6)

Base: main `527feae132c507c7d6860b1782f86dbaf8c23bdb`. El respaldo de Alberto ya
contenía una posición fija anterior a v5, pero no había control para cambiarla.
Se reutiliza el número de posición manual como selector táctil, con una acción
explícita para fijar/liberar y confirmación en el panel. El estado fijo se muestra
en este mismo control, sin un distintivo adicional junto a la prioridad. La acción
conserva el puesto actual, permite Deshacer y registra su origen en la bitácora.
Se mantienen lógica de rotación, restricciones de movimiento, datos de recorridos,
prioridades, asignaciones y esquema v5. No requiere reimportación. Candidato
`efcabed5319e0df7eb06051b699579043ea5a37f`. Validación local completa: 278 pruebas en 59 archivos,
formato, lint, codificación, arquitectura, TypeScript, build y PWA. Verificación
unitaria de movimientos individuales y de grupo, puntuación, persistencia,
interacción con Deshacer y error de escritura sin cambios. Validación general remota
[52228479263](https://github.com/Badfriend20/backlog_quest/actions/runs/52228479263)
y Chromium
[52228479286](https://github.com/Badfriend20/backlog_quest/actions/runs/52228479286)
aprobadas (ocho grupos de pruebas, posición manual y táctil, persistencia, accesibilidad
y objetivo mínimo de 44 px). Integrado a main en
`be9867ef723a4facfa7b02f240759e0308f96881`. Despliegue
[52228959406](https://github.com/Badfriend20/backlog_quest/actions/runs/52228959406)
aprobado. Verificación directa: version.json 4.0.6/esquema 5 y HTML idéntico al build
local con `assets/index-CJ52UtD0.js`. Falta aceptación física de Alberto; no se modificó
su respaldo. Este checkpoint final solo actualiza documentación.

## Prioridad rápida de uso de dispositivos — 27-12-2026 (4.0.5)

Base: main `1a9ad3e2627b031f1e63f371b1e445e9798fe8ac`. Alberto quiere reducir la
preferencia de uso de ciertos dispositivos desde su catálogo. Se reutiliza la píldora
editable de prioridad con la etiqueta Prioridad de uso, guardado inmediato validado
y Deshacer. Se actualiza exclusivamente el recurso; el ranking ya usa su prioridad
(S 8, Alta 6, Media 3 y Baja 0 antes del peso), y no se cambian la fórmula, la
disponibilidad, las prioridades de actividad, la lista ni el historial. V5 no cambia.
Candidato `bffe899f129329485e27478317b612bc9110ed98`. Validación local completa:
274 pruebas en 59 archivos, formato, lint, codificación, arquitectura, TypeScript,
compilación y PWA. Pruebas unitarias de puntuación y persistencia V5, interacción
React con Deshacer y fallo de escritura sin alterar el estado, y pruebas Chromium
de cambio y verificación de objetivos táctiles. Validación general remota
[52224654377](https://github.com/Badfriend20/backlog_quest/actions/runs/52224654377) aprobada.
Chromium [52224654079](https://github.com/Badfriend20/backlog_quest/actions/runs/52224654079)
detectó un timeout de navegación inmediatamente después del arrastre táctil de Lista;
la verificación del catálogo se aísla en un contexto móvil independiente. El código
de aplicación no cambia. Candidato final `6d167138ff02a36b70f935ff36f4b77fc2a52330`:
validación general [52225343766](https://github.com/Badfriend20/backlog_quest/actions/runs/52225343766)
y Chromium [52225343778](https://github.com/Badfriend20/backlog_quest/actions/runs/52225343778)
aprobados (ocho grupos; selector directo de dispositivo en escritorio y táctil de 390 px,
objetivo mínimo de 44 px y guardado). Integrado a main en
`65e96e61b0201dcc92a800b0200ab4ff330c0795`. Despliegue
[52225740454](https://github.com/Badfriend20/backlog_quest/actions/runs/52225740454) aprobado.
Verificación directa: version.json 4.0.5/esquema 5 y HTML idéntico al build local
con `assets/index-C8Y4BmKK.js`. Falta únicamente aceptación física de Alberto.
Este checkpoint final solo modifica documentación.

## Revisión de Lista y asignaciones — 27-12-2026 (4.0.4)

Base: main `03333bff8074d91438bd1ddfaf3219d790030ec3`. Alberto quiere revisar y
repriorizar toda la Lista, además de distribuir los juegos entre dispositivos sin editar
cada partida. Se amplía Organizar con órdenes de revisión no persistentes, filtro de
asignaciones y operaciones de grupo independientes. El control de asignación individual
permite elegir dispositivo, copia vinculada o vincular explícitamente una compatible,
y regresar a automático. Asignaciones fijas restringen el ranking y preseleccionan el
contexto de activación; no transfieren recorridos, no modifican su historial y no cambian
las posiciones ni prioridades. V5 incorpora el indicador opcional `deviceFixed`.
No se requiere reimportación. Candidato `1338d584a3a76442cb602f640c099e0082cd5aa3`.
Validación local completa: 271 pruebas en 58 archivos, formato, lint, codificación,
arquitectura, TypeScript, build y PWA. Validación remota
[52216460825](https://github.com/Badfriend20/backlog_quest/actions/runs/52216460825) aprobada.
Se agregó una prueba de interacción React para asignar, vincular explícitamente,
activar con el contexto, revisar por nombre y dispositivo, aplicar prioridad y
volver a automático. Chromium
[52216460823](https://github.com/Badfriend20/backlog_quest/actions/runs/52216460823)
aprobado (ocho grupos, incluidas regresiones móviles y accesibilidad; la fase 5
verifica edición individual y por grupo manteniendo posiciones y recorridos).
Integrado a main en `de3da24e26f9dddc8971118707aaa769356a8434`. Despliegue
[52216996236](https://github.com/Badfriend20/backlog_quest/actions/runs/52216996236) aprobado.
Comprobación directa: version.json 4.0.4/esquema 5 y HTML idéntico al build local
con `assets/index-I5QRsO6W.js`. Falta únicamente aceptación física de Alberto.
Este checkpoint final solo modifica documentación.

## Consistencia visual de chips — 25-12-2026 (4.0.3)

Base: main `6044692e3a78e7c6cfe7398011aaf9e605f4cfcb`. Una captura de Biblioteca
muestra la píldora de prioridad de 44 px de altura frente al estado compacto; sus
distintos anchos provocan saltos de renglón. Se separa la superficie visual del
target táctil, se reutiliza PriorityChip, se reduce el chevron, se reserva el ancho de los cuatro valores de prioridad y se alinean ambos
indicadores en columnas estables de Biblioteca. Se conserva el selector compartido
en todas sus vistas, el área táctil mínima de 44 px, la accesibilidad, la lógica de
prioridad/rotación y el esquema v5. No se requiere reimportar. Candidato `3dbf5049f6aeb1d9fd160596218b6f1bb3285c7f`. Validación local completa: 266 pruebas, formato, lint, arquitectura, build y PWA. Validación general [51869535261](https://github.com/Badfriend20/backlog_quest/actions/runs/51869535261) y Chromium [51869535268](https://github.com/Badfriend20/backlog_quest/actions/runs/51869535268), ocho grupos aprobados. La prueba fase 7 comprueba a 360/384/412/1280 px alineación y altura de las píldoras, target táctil de 44 px, cambio de Baja a Media sin variación de ancho, y listas y cuadrícula. Integrado a main en `3b99a0ee6fd81914f3e9635c5cc1e77a9bd244f6`. Despliegue [51869905347](https://github.com/Badfriend20/backlog_quest/actions/runs/51869905347) aprobado y verificado directamente: version.json 4.0.3/esquema 5 y HTML idéntico al build con `assets/index-Bw07jeBi.js`. Pendiente únicamente la aceptación física de Alberto. Este checkpoint solo modifica documentación.

## Refinamiento de prioridades y rotación — 25-12-2026 (4.0.2)

Base: main `6fff86cf46b1b7b62608df4dd2415e8359dd4539` (4.0.1). Alberto necesita
editar prioridad desde Próximos y Lista y recuperar dispositivos rezagados. El selector
compartido se conecta a la acción de prioridad existente; Lista manual ya lo tenía.
La rotación solo evaluaba la copia/dispositivo preferido y contaba terminaciones.
Ahora evalúa combinaciones enlazadas y compatibles, contabiliza el último registro
fechado de cada contexto de ejecución (incluye inicios y transferencias), deduplica por
recurso/día y mantiene el peso de ocupación. La diversidad ahora resta por cada sugerencia previa del mismo recurso en toda la ventana, además de una penalización adicional por la tercera consecutiva. La preferencia desempata,
sin convertirse en una restricción dura; los filtros sí restringen la combinación.
No se infieren sesiones sin vínculo, ni se inventan fechas. Las tarjetas muestran
el último uso registrado y Activar abre el editor preseleccionado, sin cambiar
preferencias ni crear registros. El esquema v5 permanece igual. No hay reimportación.
Pruebas directas iniciales: 60 aprobadas, incluyendo interacción React con persistencia
y preselección. Candidato final `49c6c2d4da0745346926a0f2c5d38b01c8a8c33b`:
validación local completa (266 pruebas en 56 archivos, lint, formato, arquitectura,
TypeScript, build y PWA); validación remota
[51866704372](https://github.com/Badfriend20/backlog_quest/actions/runs/51866704372)
aprobada. En la primera validación se detectó una fixture con una unión de TypeScript
incorrecta y se corrigió antes del cierre. Una prueba privada de la ventana con el
último respaldo confirmó que aumenta la diversidad manteniendo los pesos y sin alterar
el respaldo; no se incluyen los datos personales. Chromium
[51866704370](https://github.com/Badfriend20/backlog_quest/actions/runs/51866704370)
aprobado (los ocho grupos). Integrado a main en `8820e0a5f2c5b60ae95b9a78682985aa063af356`. Despliegue [51867101587](https://github.com/Badfriend20/backlog_quest/actions/runs/51867101587) aprobado; verificación directa en Pages: version.json 4.0.2/esquema 5 y HTML idéntico al build validado con `assets/index-C1_Hyaor.js`. Falta solamente la prueba de Alberto. No se necesita reimportar el JSON. Este checkpoint final solo modifica documentación.

## Refinamiento posterior al corte — 25-12-2026 (4.0.1)

Alberto detectó que editar el dispositivo de una partida no aclaraba por qué Guardar
seguía deshabilitado. El caso reproducido: un dispositivo registrado en otra copia
del mismo juego. Se resolvió en el editor de ejecución: selección de dispositivos
activos, elección explícita de otra copia compatible o enlace a la actual cuando
el catálogo lo permite, feedback visible junto a Guardar y distinción de corrección
frente a transferencia real. La conexión nueva se persiste solamente con el guardado
completo; cancelar no altera relaciones. No se modifica el esquema v5 ni se requiere
reimportar. Validación local completa: 259 pruebas, formato, lint, arquitectura, build y PWA.
Validación general remota 51863867854 aprobada. En Browser 51863867913 pasan los otros siete
grupos; smoke-creation se detuvo al localizar el selector de propiedad durante la preparación
del caso nuevo (antes de probar la corrección). Se ajusta la prueba y se repite.
La auditoría del caso real en memoria preservó identidad, fecha y agenda; no se alteró
el respaldo personal ni se versionan sus datos. Candidato final
`727c6bdd55aeb4e0af79a95f47bfb831cc5485d5`: validación general
[51864387145](https://github.com/Badfriend20/backlog_quest/actions/runs/51864387145) y los
ocho grupos de Chromium [51864387118](https://github.com/Badfriend20/backlog_quest/actions/runs/51864387118)
aprobados, incluyendo el flujo nuevo y su recarga en escritorio y móvil. Integrado a main
en `1030c866325df821bfa1eef01085de7336e60a26`. Despliegue
[51864761607](https://github.com/Badfriend20/backlog_quest/actions/runs/51864761607) aprobado
y verificado directamente en Pages: version.json 4.0.1/esquema 5,
HTML idéntico al build validado con `assets/index-Bn5av4Uv.js`. Pendiente prueba real de Alberto;
no necesita reimportar ni convertir sus datos. Este checkpoint final solo modifica documentación.

## Punto de retoma — 25-12-2026

- Último incremento funcional: **bloque 5**, candidato 4.0.0 `6f0ebcee1895582e8f6427a576e9f4492cb12474`.
  Implementación inicial del esquema: `03fc4263d91ea34ce72dedd2118350ab46757abe`.
  Checkpoint inicial: `72925f6c757b9dc6765b1be38473933cdb890e57`.
  Validación inicial: **253 pruebas en 56 archivos**, formato, lint, codificación,
  arquitectura, TypeScript, Vite/PWA, configuración de Pages. Se retiraron pruebas de
  migradores y escritores eliminados y se agregaron casos del contrato estricto v5.
  Se probó el ciclo exacto del ejemplo ficticio de videojuegos con la auditoría local.
- El documento [v5](CREATION_FINAL_SCHEMA.md) es el único formato de lectura/escritura
  completo. Se retiraron los lectores v1–v4, el migrador, el diagnóstico de transición y
  `pendingConversion`; no se leen las claves anteriores. Las misiones y agenda se proyectan
  desde los recorridos. El espacio vacío no contiene datos personales.
- Bloque 4: `e8a768fb40716ad87536cd604dcea2574171860c`; bloque 3:
  `36a87d32a4249ad5b754cde603a77191287e6c35`; bloque 2 y 1 constan en el historial de la rama.
- **Siguiente paso:** prueba independiente de Alberto con la versión ya disponible en Pages. El último JSON fue convertido,
  auditado y entregado de forma privada; consultar «Cierre del bloque 5». No se versionan datos personales.
  Alberto puede importar el respaldo v5 desde Configuración → Importar JSON → Reemplazar datos
  y realizará la prueba independiente en su equipo a partir de Pages.
- Checkpoint: actualizar este documento **antes de empezar cada bloque**, después de cada incremento
  verificable y al cerrar. Registrar commit/base, archivos clave, pruebas ejecutadas/fallidas, decisiones,
  límites, siguiente trabajo y pasos exactos de retoma. Si se interrumpe el chat, usar main como
  fuente de verdad después del corte; no repetir bloques completados.
- Regla explícita de Alberto, ratificada durante el bloque 3: **no hay requisito de backward compatibility**.
  Se pueden cambiar o eliminar las estructuras, contratos, nombres, APIs, IDs técnicos y formatos anteriores
  cuando haya un modelo mejor. Preservar los hechos reales (partidas, progreso, fechas conocidas, notas,
  resultados y relaciones con significado) es distinto de preservar sus viejos contratos. Convertir una vez;
  no mantener lectores/escritores v2 como servicio de compatibilidad permanente. No guardar dos fuentes.
- Ratificación de Alberto del 25-12-2026: **tampoco hay que migrar automáticamente** ni
  importar el JSON de legado desde la app. Él puede proporcionar su último JSON y el agente
  convertirlo por separado al esquema definitivo. Se permite arrancar desde cero, cambiar las
  claves de almacenamiento y diseñar la solución óptima sin adaptadores de legado. No bloquear
  el desarrollo por esperar el JSON; pedirlo para preparar y validar el respaldo concreto antes
  del corte. El original se conserva intacto; la aplicación solo importa el documento nuevo.
  Ver [ADR 0004](adr/0004-evolucion-sin-compatibilidad-retroactiva.md).

## Cierre del bloque 5 — respaldo y CI (25-12-2026)

- CI remoto de `b501f80`: pruebas unitarias, compilación, lint, formato y arquitectura
  aprobados; el paso de paquete de auditoría apuntaba al migrador eliminado y el smoke
  de fase 4 reimportaba por error la proyección de prueba en vez del documento exportado.
  Smoke de creación aprobado en Chromium. Corregir ambos casos y ejecutar todos los
  smoke aunque uno falle para detectar posibles regresiones restantes.
- Se recibió y convirtió el respaldo más reciente en un archivo externo al repositorio.
  Se verificó inventario, relaciones, fechas, historial, terminaciones, agenda, portadas,
  preferencias y privacidad; los pocos ajustes de coherencia se comunicaron al usuario.
  Una auditoría local del archivo v5 y una prueba aislada con el adaptador real
  (importar, persistir, recargar, exportar y reimportar) pasaron. Se entregó el JSON en
  privado; el original sigue intacto. Ningún respaldo ni detalle personal se versiona.
- `2356bf2bcae62bc5cc6c69edbff97357d3685847`: corregidos los dos problemas de scripts CI,
  validación general remota aprobada (run 51859515347). Browser smoke completo (run 51859515410) todavía en curso al registrar este punto. No publicar a main hasta que
  la revisión de navegador y cualquier corrección restante estén verificadas.

- Revisión del run 51859515410: fases 3, 4, 6, 7-PWA y 8 aprobadas. Se detectaron
  fallos de recarga del smoke de creación, persistencia de excepciones de agenda de fase 5
  y densidad móvil en fase 7. Se está corrigiendo y verificando antes de integrar a main.
  También se prueba el cierre de recorridos con agenda y la modificación puntual de duración.

- `d73e42c1ded1edea09b5b1979385065a9384df04`: validación general remota exitosa
  (51860638204), 256 pruebas locales y auditoría privada exitosa. En Chromium
  (51860638225) pasan creación, calendario, PWA y demás smoke salvo fase 7 en
  orden manual de 360 px (361 px frente al umbral de 360 px; rotación sugerida
  ya corregida). La versión de lanzamiento 4.0.0 publicará el esquema v5.
  Agrupar el encabezado de orden manual y sus resultados como en la rotación
  sugerida; repetir CI antes de integrar.

- Candidato 4.0.0 `6f0ebcee1895582e8f6427a576e9f4492cb12474`: validación local completa
  (**256 pruebas / 56 archivos**, formato, lint, arquitectura, build y PWA); validación remota
  [51861078886](https://github.com/Badfriend20/backlog_quest/actions/runs/51861078886) exitosa.
  Browser [51861078923](https://github.com/Badfriend20/backlog_quest/actions/runs/51861078923) exitosa:
  ocho grupos smoke, Chromium móvil y escritorio, PWA offline/actualización, accesibilidad y persistencia.
  Aprobado el corte a main. La prueba independiente de Alberto permanece por realizar en Pages; no equivale a CI.
  Correcciones: excepciones canónicas sin campos de proyección; guardado real antes de informar éxito;
  agenda histórica al cerrar recorrido; excepción de cambio de duración compatible con la recurrencia;
  agrupación del encabezado de orden manual y correcta densidad móvil. La aplicación muestra 4.0.0
  y `version.json` declara versión de respaldo 5.

- **Corte completado:** main en `b96db41ec21e2f907fe0a5c6874c6925fa5eefd2`, despliegue
  [51861604845](https://github.com/Badfriend20/backlog_quest/actions/runs/51861604845) exitoso
  (build y publicación). Se verificó HTTP directamente en Pages: [version.json](https://badfriend20.github.io/backlog_quest/version.json)
  declara 4.0.0 y esquema 5, la página referencia `assets/index-CbLU9Y7h.js` y su HTML
  coincide byte por byte con el build local validado. Este checkpoint posterior solo modifica documentación.
  Pendiente exclusivamente la aceptación práctica del usuario en sus equipos; si detecta una dificultad,
  abrir un nuevo refinamiento desde main sin reintroducir contratos o migradores de legado.

## Evidencia histórica por bloques — estado antes del corte

Estos apartados registran lo comprobado en cada incremento; para el estado vigente usar el checkpoint superior.

### Evidencia de bloque 1

- Contrato y decisiones: [CREATION_DOMAIN_MODEL](CREATION_DOMAIN_MODEL.md).
- Núcleo: `model.ts`, `catalog.ts`, `journeys.ts`, `rules.ts`, `projections.ts`,
  `integrity.ts`; pruebas de comportamiento y coherencia junto a ellos.
- Pruebas nuevas: actividad mínima, accesos múltiples, ámbito completo o contenido,
  compatibilidad, identidad, historial, planificación, retiro y restauración, cambios de
  contexto, sesiones, orden e intención; diagnóstico de ejemplos y contradicciones.
- AC01, AC03, AC05–AC09, AC12 y AC15 tienen cobertura de reglas parcial o directa en dominio,
  no aprobación de UI. AC02, AC04, AC10/11, AC13/14 y AC16 requieren los bloques siguientes.
- No se ha convertido ni alterado un respaldo personal; los seis ejemplos se leen en pruebas.
- Ausencia de vínculo real no debe provocar un registro ficticio ni bloquear por defecto.

### Evidencia de bloque 2

- [Guía y contrato de creación](CREATION_FLOW.md), con inventario de la futura envoltura por espacio.
- Alta mínima (sin contenido principal automático), accesos y contenidos desde el detalle o desde el mismo editor;
  catálogos inline, presets en un toque, datos avanzados plegados, IDs técnicos ocultos.
- Borrador de padre e hijos con un solo guardado persistente y deshacer; descartar no deja catálogos huérfanos.
  Las pruebas interactivas de React simulan acciones reales sobre el DOM; las pruebas de Chromium quedan pendientes
  de ejecución en CI (el navegador de desarrollo de esta sesión no estaba disponible).
- AC01, AC02, AC03, AC10 y AC12 cubiertos en pruebas de interacción o dominio; AC04 cubierto hasta agregar el
  contenido, pendiente de iniciar el recorrido. AC14 cubierto parcialmente por normalización/recarga simulada;
  el nuevo formato aún no se persiste. AC16 cubierto en Gaming/Lectura; restantes perfiles y revisión física pendientes.
- Se usa un puente temporal acotado para proyectar las altas canónicas al documento de trabajo que leen las
  pantallas antiguas. No se despliega ni se convierte información personal. El retiro histórico completo espera al bloque 3.

### Evidencia de bloque 3

- Contrato y flujo: [CREATION_EXECUTION_FLOW](CREATION_EXECUTION_FLOW.md).
- Un editor contextual de partida con cuatro intenciones (nueva, continuar, planificar y pasada).
  Ámbito completo o contenido; acceso y recurso opcionales; no selección automática del primer vínculo.
  La agenda comienza vacía; cambiar de acceso exige confirmación de continuidad. El historial admite fechas desconocidas.
- Comandos `executionCommands.ts`, `executionModel.ts`, `executionProjection.ts` y
  `relationLifecycle.ts`. Se reutiliza el dominio canónico; la misión y su historia comparten recorrido.
  El usuario puede cerrar una ejecución sin cerrar otras, pausar, aplazar, volver a activar y retirar/restaurar
  las relaciones con su identidad. La agenda y el histórico de contextos quedan en el recorrido.
- `executionDocument.ts`: documento de transición v3. Los recorridos gestionados se guardan una sola vez;
  se excluyen del documento sus espejos de misión, partida, regla y excepción. Se reconstruyen en memoria
  para las pantallas. No se convierte todavía el resto del respaldo. La raíz sigue usando agregados anteriores
  hasta construir el documento global; no constituye un compromiso con v2.
- Pruebas de aplicación, persistencia e interacción de React: inicio sin relaciones, dos ejecuciones independientes,
  pausa y continuación por ID, cierre aislado, planificación sin fecha inventada, historia pasada sin misión,
  continuidad de acceso, retiro/restauración y recarga del documento sin espejos. El smoke Chromium incluye
  escritorio y móvil, pero no se ha podido ejecutar localmente; no se verificaron capturas físicas.
- AC04–AC09 y AC15 tienen cobertura de dominio e integración; AC14 incluye guardado/recarga de documento v3
  y storage simulado. Falta verificar toda la matriz de aceptación en Chromium y con el respaldo real.
- Decisiones pendientes: terminar proyecciones globales de métricas/estado, consolidación de envoltura e
  importación por espacio, resolver discrepancias de registros históricos en el preflight, borrar los escritores
  y tipos anteriores que aún existen como transición y cerrar con el único formato nuevo. No se tocó un respaldo
  personal ni main. El bloque 5 conserva responsabilidad de prueba y corte global.

### Evidencia de bloque 4

- [Flujo de espacios y persistencia](CREATION_WORKSPACE_FLOW.md). El nombre del espacio activo
  abre su gestión directamente. Nuevo espacio vacío, perfil general inicialmente y editable,
  sugerencias de catálogo opt-in, reutilización selectiva por origen y grupo;
  apariencia y planificación opcionales, cero historial copiado.
- Duplicar es una acción aparte que pide confirmación explícita de todo (incluido privado).
  `workspaceCopy.ts` crea nuevas identidades y remapea relaciones, historial, agenda y ajustes.
- `spaceDocument.ts` concentra las escrituras completas v4 (alta, guardado, exportación,
  recarga, duplicación, vacío, demo e importación de conjunto versión 2).
  Las ejecuciones gestionadas siguen sin espejos persistentes. `pendingConversion` solamente
  contiene los hechos antiguos aún no convertidos. Los nuevos espacios no lo necesitan.
- Pruebas de dominio y DOM React, almacenamiento aislado por pestaña, recarga de espacio nuevo
  con recurso seleccionado, duplicación de recorrido con agenda, importación de paquete y rechazo
  de escrituras obsoletas o inválidas. Una exportación parcial de actividad con ejecución abierta
  se bloquea, orientando al respaldo completo para evitar dejar un recorrido sin misión/agenda.
- AC11 (espacios independientes) y AC16 (vocabulario explícito) están cubiertos en dominio y/o
  DOM React; AC14 aumenta cobertura con v4 y recarga. Los scripts Chromium incluyen aplicación
  real en escritorio y móvil, pero en este entorno falta Playwright como dependencia ESM y el
  binario Chromium; se intentó ejecutar y no arrancó. No se verificaron capturas ni la matriz física.
- Decisión: mantener el lenguaje visual existente, no ampliar innecesariamente el alta;
  conservar las etiquetas básicas de estado de la app, no los catálogos del origen.
  Falta la conversión real, revisión de transferencias parciales, integridad global y retiro
  de proyecciones/campos/lectores transitorios. No desplegar aún.

### Evidencia de bloque 5

- Contrato actual: [CREATION_FINAL_SCHEMA](CREATION_FINAL_SCHEMA.md).
  `spaceRecords.ts`, `spaceValidation.ts` y `spaceDocument.ts` definen y validan
  la envoltura definitiva (v5). Cada actividad contiene sus accesos y recorridos; la agenda
  y sus excepciones pertenecen al recorrido. El progreso global deriva terminaciones y
  repeticiones sin duplicar los contadores. Se validan relaciones, IDs, resultados y estructura.
- Se retiraron migradores, campos de transición, lectores antiguos y los comandos de ejecución
  alternativos. Claves de localStorage v5, paquete de espacios v5, importación/exportación
  parcial v5, estado inicial y seis demos v5. Las claves de legado no se borran ni se leen.
  Las preferencias y la clasificación/orden de lista se mantienen como hechos editables,
  y los tipos de pantalla son proyecciones internas; no son un contrato importable anterior.
- Pruebas de interacción DOM React para el flujo de creación con serialización y lectura reales
  después de cada guardado. Pruebas del rechazo de formatos antiguos, campos duplicados,
  relaciones inexistentes, estado vacío, cierre incoherente y roundtrip de documento.
  En exportación parcial se bloquean recorridos abiertos, pues la transferencia de cola y agenda
  completas exige respaldo del espacio. Los recorridos cerrados conservan sus capturas y contextos.
- Validación completa local exitosa (253/56), sintaxis de los scripts smoke comprobada y
  auditoría local de ejemplo exacta. Los smoke Chromium se actualizaron al formato v5,
  pero en el entorno de ejecución no hay módulo ESM de Playwright ni binario de Chromium:
  `node scripts/smoke-creation.mjs` devolvió ERR_MODULE_NOT_FOUND en aquel entorno.
  La revisión automatizada de navegador se completó posteriormente en GitHub Actions; ver checkpoint superior.
- En la implementación inicial del bloque 5 todavía no había transformación de datos reales ni integración a main. La reducción del número de
  pruebas frente a bloque 4 corresponde a la retirada de migradores, diagnóstico de transición y
  escritores alternativos, no a fallos ignorados. El código y los ejemplos están en la rama.

## Cómo retomar el cierre del bloque 5

1. Consultar el checkpoint superior y abrir main si el corte ya se publicó; si aún está pendiente,
   abrir `refactor/creation-domain`. Leer CONTEXT, ADR 0004, [esquema v5](CREATION_FINAL_SCHEMA.md),
   [roadmap](CREATION_UX_ROADMAP.md) y este checkpoint. No repetir bloques 1–5.
2. Solo si se requiere una nueva conversión, solicitar a Alberto su último JSON o paquete.
   El respaldo v5 de este corte ya fue auditado y entregado. Conservar el original verificable sin modificar;
   convertir una copia **una sola vez, fuera de la aplicación**. No subir datos privados al repo.
   Reportar inventario comparado y discrepancias de hechos. No inventar fechas, progreso ni
   relaciones; consultar los casos ambiguos. Entregar el JSON v5 importable una vez validado.
3. Ejecutar `node scripts/audit-private-backup.mjs /ruta/respaldo-v5.json`, pruebas de
   import/export/recarga y revisión móvil/escritorio de la matriz del roadmap, además de CI.
   No fusionar ni publicar mientras falte evidencia del corte. Actualizar este documento
   antes y después de cada incremento verificable.
4. Solo tras validar datos y flujos, integrar a main y verificar Pages; entonces marcar el
   bloque 5 completo y publicar el nuevo formato. Ninguna compatibilidad automática.

**Decisiones del bloque 2 aún por revisar si aplica:** en bloque 2 se decidió que canal o forma de acceso identifican una copia sin requerir
ambos; las opciones nuevas se guardan solamente junto con la actividad/relación, y una plantilla nueva
requiere guardar el registro primero. Se conserva el comportamiento histórico al consultar, no se elimina
una relación referenciada mientras no exista retiro canónico conectado a UI. Validar estos comportamientos
si algún escenario práctico de Alberto requiere refinamiento.
