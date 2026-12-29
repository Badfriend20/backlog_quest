# Seguimiento vivo · Backlog Quest 5.0

**Última actualización:** 29-12-2026 (zona America/Mexico_City).
**Rama autoritativa para mantenimiento:** `main`. `transformation/v5` conserva el historial.
**Base funcional estable:** 4.0.6, `e9a49e9c44f000a3aa6c3e86f45f2f70adac89cb`.
**Versión publicada:** app 5.0.6, contrato v6.
**Estado actual:** B0–B2 cerrados en diseño; B3 cerrado a su alcance técnico; B4 cerrado a su alcance técnico; B5 cerrado a su alcance técnico; B6.01–06 cerradas a su alcance técnico y de publicación; aceptación física no disponible por Q12.
Gates reales B2/B3/B4/B5 en CI aprobados y capturas revisadas; aceptación física en B6.
43 de 43 tareas cerradas a su alcance técnico acordado (100%); CI, integración y verificación pública aprobadas. Aceptación física y transición de una instalación legacy real no verificadas, no bloqueantes por Q12.
Runtime nuevo en v5/, independiente de src y dist. La versión anterior se preserva en rollback/4.0.6-pre-v5.

## Resumen por fase

| Bloque                 | Estado            | Alcance                                                                           | Salida pendiente                                                               |
| ---------------------- | ----------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| B0 Producto            | Cerrado           | Inventario, problemas, decisiones, roadmap, aceptación y continuidad              | Ninguna                                                                        |
| B1 Dominio y JSON      | Cerrado           | Modelo, estados, esquema v6, comandos, invariantes, mapa de conversión; Q01–06    | Ninguna a nivel de especificación; implementación pendiente                    |
| B2 UX y sistema visual | Cerrado en diseño | Auditoría, UX-01–07, tokens, prototipo y Q07–08                                   | Gate real B3 aprobado; aceptación física B6                                    |
| B3 Base nueva          | Cerrado técnico   | Runtime, transacciones, UI, espacios, JSON, PWA, CI; Q09                          | Aceptación física/actualización entre releases B6; tema custom B4–6            |
| B4 Núcleo              | Cerrado técnico   | Biblioteca, relaciones/catálogos, ejecuciones, historial y extensiones por perfil | Gate final aprobado; agenda, ranking y aceptación B5/B6                        |
| B5 Planificación       | Cerrado técnico   | Lista, asignación, rotación, agenda, Inicio; Q10                                  | Criterios de corte, verificación física y extensiones B6                       |
| B6 Corte               | Cerrado técnico   | último respaldo, conversión puntual, publicación verificada y rollback; Q11–12     | Aceptación física no disponible; transición legacy instalada no comprobada     |

## B0 — subtareas

| Tarea                       | Estado | Evidencia                                                                                                 |
| --------------------------- | ------ | --------------------------------------------------------------------------------------------------------- |
| B0.01 Baseline y contexto   | Hecha  | main 4.0.6 y documentos/código inspeccionados; branch nueva no sustituye app                              |
| B0.02 Inventario            | Hecha  | 68 capacidades F01–F68, siete vistas y las 16 entradas de configuración; disposiciones y alcance          |
| B0.03 Auditoría             | Hecha  | 16 hallazgos H-01–H-16; respaldo v5 actual de referencia validado mediante round-trip, privado intacto    |
| B0.04 Producto y decisiones | Hecha  | PRODUCT.md, DECISIONS.md; acuerdos D01–D06, direcciones D07–D15, Q01–Q12                                  |
| B0.05 Continuidad           | Hecha  | ROADMAP, ACCEPTANCE (30 casos AC), README transformation y router raíz                                    |
| B0.06 Cierre                | Hecha  | Formato, enlaces e IDs verificados; npm run validate de la base aprobada; commit documental de checkpoint |

### Criterio de salida B0

No se requieren pantallas ni código nuevo: la salida es entender qué hay, qué perseguimos,
qué se reconstruye y cómo se verifica. Las pruebas automáticas y el despliegue de 4.0.6
son evidencia histórica de la base, no de 5.0. Los AC quedan pendientes de sus bloques.
Se confirma la clasificación de funciones, no el diseño de cada campo del JSON. Extensiones
deben resolverse antes del corte y no existen aún decisiones sobre datos personales
de identidad física o compatibilidades ambiguas.

## B1 — subtareas (cerrado)

| Tarea | Resultado y evidencia                                                                                                                                           |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1.01 | [DOMAIN_MODEL.md](DOMAIN_MODEL.md): identidad, cardinalidades, alta mínima y perfiles de espacio                                                                |
| B1.02 | Políticas reutilizables y excepciones; identidad física vs entorno, fusión/transferencia/retiro/eliminación; ejemplos 02 y 07–09                                |
| B1.03 | Disponibilidad/intención/ejecución, resultado y crédito, sesiones, progreso y snapshots                                                                         |
| B1.04 | Orden/pins, asignación fija/auto, prioridades separadas, agenda y datos opcionales; B5 decide fórmula                                                           |
| B1.05 | [DATA_SCHEMA.md](DATA_SCHEMA.md) y [schema](contract/space-v6.schema.json), 11 JSON sintéticos, validador de especificación independiente del runtime           |
| B1.06 | [CONVERSION_MAP.md](CONVERSION_MAP.md): mapa conceptual de v5, casos ambiguos, preferencias y control de pérdidas                                               |
| B1.07 | [COMMANDS.md](COMMANDS.md): comandos, transacciones, errores, invariantes; D16–D24 y Q01–Q06 cerradas en diseño, Q07 parcial, aceptación y roadmap actualizados |

### Validación y checkpoint B1

- Rama de trabajo `transformation/v5`, base comprobada B0
  `fadad1f13ac2669a5efd2f2840cdc236e968ae9c`. Se modifica solo
  `docs/transformation/`; main y runtime de 4.0.6 permanecen intactos.
- `python docs/transformation/contract/verify_contract.py`: PASS 11 documentos,
  31 contraejemplos rechazados, 15 casos de compatibilidad, 6 comprobaciones de
  fusión/transferencia/crédito. Se verifican estructura y reglas semánticas
  representativas, no comandos de aplicación. Dependencia de verificación
  Python 3 + jsonschema; no nueva dependencia de la PWA.
- B1 no convierte el JSON personal y no lo incluye en Git. Los documentos de
  conversión describen reglas, no un migrador. No hay nuevo runtime, despliegue
  ni pruebas de navegador físico. Todos los AC de aplicación quedan pendientes.
- `npm run validate` de baseline: aprobado (formato, lint, texto, 278/278
  pruebas en 59 archivos, arquitectura, TypeScript, build y check:pages/PWA);
  asset de entrada `assets/index-CJ52UtD0.js` sigue idéntico a 4.0.6.
  Comprobados 43 IDs de tareas únicos (13 cerradas/30 pendientes), enlaces
  Markdown locales y git diff --check. No es evidencia de runtime v6.
- El checkpoint es el commit que contiene esta revisión; comprobar HEAD/ref
  remoto y árbol limpio al retomar. La copia B0 en main es punto de descubrimiento,
  no la autoridad de avance.

## B2 — subtareas (cerrado en diseño)

| Tarea | Resultado                                                                                                                                                                                    |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B2.01 | [VISUAL_AUDIT.md](VISUAL_AUDIT.md): 20 familias de UI y hallazgos; conservar identidad, adaptar primitives, reemplazar composición/controladores                                             |
| B2.02 | [USER_FLOWS.md](USER_FLOWS.md): arquitectura por intención, seis perfiles y capacidades, una ruta por operación                                                                              |
| B2.03 | UX-01–05, demo de alta mínima, acceso/plataforma contextual, partes, estados, cambio de entorno, error, excepción, continuidad y cierre                                                      |
| B2.04 | UX-06–07: revisión, prioridad, orden/pin, asignación, catálogos y preview de relaciones; escenario de 85 asignaciones                                                                        |
| B2.05 | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): tokens y temas, roles, 44 px, interacción, estados, responsive y accesibilidad                                                                         |
| B2.06 | [Prototipo autónomo](prototype/index.html), [verificación](prototype/VERIFICATION.md), D25–D32 y Q07–Q08 resueltas en diseño; gate real trasladado a B3.03/B3.06 (D32), aprobación física B6 |

### Validaciones y checkpoint B2

- Rama `transformation/v5`, base B1 comprobada `c3878447b464ec02a066a5799892040ea9555091`.
  Cambios sólo `docs/transformation/`. No se implementa ni despliega nuevo runtime;
  no modificación de main, configuración de despliegue ni respaldo privado.
- `node --test docs/transformation/prototype/verify.mjs` aprobado: 13 tests
  (11 recorridos DOM, suite padre y prueba de contraste/CSS), 32 pares de contraste
  y 7 comprobaciones estáticas. Caso de 85 asignaciones verificadas en demo y
  hecho histórico intacto. El prototipo no serializa v6 ni pretende ser runtime.
- Chromium/Playwright están sin binario disponible en el entorno; prueba de arranque
  fallida. `verify-browser.mjs` queda preparado para 360/384/412/768/1280 y seis
  estados por tamaño. No hay revisión de capturas ni geometría exitosa, no afirmar AC
  20–22 aprobados, no hay aceptación de Alberto. Gate pendiente explícito B3.03/B3.06;
  aprobación física y corte B6. Ver documentación de límites y comando.
- Baseline: npm run validate aprobada (278/278 tests, 59 archivos, formato,
  lint, texto, arquitectura, TS, build, check:pages/PWA; asset index-CJ52UtD0.js
  sin cambios); format/lint local de los archivos posteriores.
- Contrato B1 se vuelve a validar; 43 IDs y enlaces locales verificados.
  El checkpoint es el commit que contiene esta revisión; confirmar remoto y árbol limpio.
- Q07: 12 extensiones clasificadas a nivel de diseño en USER_FLOWS §5; B3–B6
  implementan y acuerdan equivalencias/diferimientos con Alberto. Q09–Q12 pendientes.

## B3 — fundación nueva (cerrado técnico)

| Tarea | Estado | Evidencia                                                                                                                                             |
| ----- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| B3.01 | Hecha  | ARCHITECTURE.md, estructura aislada, generador, prueba de fronteras, Q09                                                                              |
| B3.02 | Hecha  | AJV + I01–I13, IndexedDB real, revisión/CAS entre pestañas, cuota simulada, snapshot/recuperación y pruebas                                           |
| B3.03 | Hecha  | Primitives/tokens, shell, temas base, texto, feedback, campos explícitos, 5 tamaños, axe y Back/Escape en Chromium; revisión de capturas              |
| B3.04 | Hecha  | Perfiles limpios, selección, archivo/restauración, copia explícita, demo, capacidades y portabilidad; pruebas de comandos/aislamiento                 |
| B3.05 | Hecha  | Import/export v6, preview, backup, recuperación y offline reales, actualización manual preparada; instalación/actualización entre versiones física B6 |
| B3.06 | Hecha  | Alta/búsqueda/recarga, grid/list, prioridad, 55 pruebas, CI verde, benchmark 1.000 en navegador y capturas                                            |

### Checkpoint B3

- Base remota B2 `aace883bef2cc770c37eb2282bafe813ef875124`. Main no modificado.
- `npm run validate:v5`: lint específico, arquitectura, tipos generados, 55/55 tests,
  TS y build PWA aprobados. Validador 5.000 títulos dentro de 2 s en test local.
  JS ~385 kB / 113 kB gzip; precache ~394 KiB. No validación física.
- AJV 8.20.0 ya presente en lock de Workbox, promovido a dependencia explícita.
  Reubicación de AJV6 para ESLint; npm ls ajv correcto y npm ci limpio aprobado en CI.
- Gate real local: Chromium sin binario, Playwright no disponible, happy-dom
  no implementa IndexedDB. No afirmar persistencia real, cuota, accesibilidad o
  offline aprobados a partir del doble ni build. Workflow aislado
  `.github/workflows/transformation-v5.yml` prepara Chromium y runner B2/B3;
  [CI 52343785558](https://github.com/Badfriend20/backlog_quest/actions/runs/52343785558):
  npm ci, validate:v5, 13 prototipo DOM aprobados; Chromium B2 aprobado en los cinco
  tamaños (30 capturas), B3 falló al localizar campo Tema tras aprobar alta/recarga/
  búsqueda/grid/list/Escape a 360px. Artefacto 18071390309. Se corrige Field con
  label/for y descripción programática; se añade axe y recuperación real al gate.
  [CI 52344389489](https://github.com/Badfriend20/backlog_quest/actions/runs/52344389489)
  en f73dd6e: verde (55 tests, build, B2 y B3 a 360/384/412/768/1280);
  B3 axe grid/claro sin violaciones, recarga/IDB, export/import, CAS, cuota
  simulada, recuperación y offline comprobados. Revisadas 55 capturas (artefacto
  18068954107). Se detectó margen vertical excesivo en escritorio/tablet, tarjeta
  única demasiado ancha y texto comprimido en lista tablet; corrección CSS,
  navegación Back del diálogo y benchmark 1.000 registros agregados al gate.
  [CI final 52345233192](https://github.com/Badfriend20/backlog_quest/actions/runs/52345233192)
  verde sobre código 64d39561ff1ede5c02fdb5f66749b7fdea1aa497: npm ci limpio,
  55/55 TS, 13/13 DOM B2, Chromium prototipo B2 + 5 tamaños B3, axe grid/claro,
  targets/no overflow, texto 200%, Escape/Back/foco, IDB, cuota simulada, CAS,
  export/import/recuperación/offline. 55 capturas en
  [artefacto 18070044243](https://github.com/Badfriend20/backlog_quest/actions/runs/52345233192/artifacts/18070044243);
  revisión visual confirmada (margen, grid y tablet corregidos). Benchmark 1.000
  títulos a 384px: importación/entrada 355 ms, filtros 463/463/447 ms,
  guardar 931 ms, recargar 356 ms; presupuestos 8s/3s/5s/5s aprobados.
  Son mediciones sintéticas del runner, no rendimiento de hardware de Alberto.
  Build final JS 385.61 kB / 113.54 kB gzip; precache 394.49 KiB.
  El commit documental de cierre conserva el árbol de código probado; no
  desencadena nuevamente la CI por tratarse exclusivamente de documentación.
- Sin datos privados, sin conversión, sin despliegue ni cambios en main.
- Temas base Midnight, claro, sistema, grafito, bosque; tema custom importado
  conservado pero fallback Midnight; aplicación segura/edición custom queda como
  extensión AC-30 B4–B6 (D37), no pérdida de datos. No hay vistas ficticias de
  Lista/Plan/relaciones. Preview público no creado, main se mantiene hasta B6.
- Aceptación física: teclado virtual, Back del teléfono, contraste de todos
  los temas y actualización entre releases en B6. Axe solo grid/claro probado;
  no prometer WCAG completa. Los AC que abarcan B4–B6 siguen parciales.

## B4 — checkpoint de cierre técnico

- Base verificada: `937670342eda9af8b1f63dcbc9a3b404aeba640f` en transformation/v5.
  Main permanece en 4.0.6 y no se consulta ni modifica el respaldo real.
- B4.01–04: implementación técnica comprobada en v5, Biblioteca/detalle, catálogos y
  operaciones masivas, partes y accesos, ejecuciones y hechos. Pruebas de
  dominio 64/64 y gate real CI 52385916158 exitoso sobre 6b95df0; 10 capturas B4 revisadas.
  Tras revisar capturas y límites: 73/73 tests, filtros importados completos,
  contexto previsto diferenciado, acceso histórico retirado y feedback con
  color correcto. Segundo gate 52386748702 aprobado sobre bfa974b.
- [B4_CORE.md](B4_CORE.md) detalla archivos, operaciones, límites, evidencia
  y límites de extensiones. B4.05–06 cerrados mediante el gate final descrito abajo.
- B4.05 refinado desde bfa974b: vocabulario de seis perfiles y overrides,
  formularios de plantillas, editor de paletas y bloqueo de contrastes inseguros.
  85/85 pruebas + lint, arquitectura, tipos, build/PWA aprobados localmente.
  Se amplía gate Chromium para perfiles y extensión AC-30.
  CI 52388171347: suite 85/85 / B2/B3 correctos; gate B4 alcanzó lectura y
  sesión de aprendizaje, falló por comprobar checklist antes del commit IDB.
  Control desactivado mientras busy y verificación espera confirmación.
  Revisada captura de perfil lectura y corregidos términos visibles.
  CI 52389147008 verificó creación de los seis perfiles, lectura, módulo,
  sesión y checklist persistido/exportado. Falló selector de campo Colección
  (etiquetado Biblioteca); corregida etiqueta explícita.
- **Cierre B4.05–06:** CI [52390078186](https://github.com/Badfriend20/backlog_quest/actions/runs/52390078186)
  aprobado sobre `267788532a01876f9c192612909d071862b7bd1c`: suite 85/85,
  build/PWA, prototipo y gates reales B2/B3/B4. Artefacto 18090845428:
  13 capturas B4 revisadas (10 recorridos responsive y 3 de perfiles/extensiones).
  Creación de seis perfiles, lectura sin equipos, módulo/sesión/checklist,
  vocabulario, tema y contraste, campos, plantilla sin historia, privacidad,
  filtros, exportación e aislamiento verificados. El mensaje de alta en perfil
  custom aún conserva género/colección literal (p. ej. «Tarea agregado a la
  biblioteca»); pulir feedback al refinar etiquetas B5. No obstaculiza guardar.
- Próximo paso exacto: **B5.01–06, comenzando B5.01** (intención/Lista,
  prioridad compartida, posición/pin y selección). Leer ROADMAP B5, DOMAIN_MODEL
  planificación, COMMANDS, USER_FLOWS UX-06, ACCEPTANCE AC-17–19/29/30 y
  DECISIONS Q10. Separar asignación/rotación de prioridad; resolver Q10 antes
  de implementar ranking. No promover a main, no migrar datos ni inferir identidad física.

## B5 — checkpoint de cierre técnico

- Base remota verificada 78928ed; véase [B5_PLANNING.md](B5_PLANNING.md)
  para fórmula Q10, decisiones y limitaciones. No se cambia schemaVersion,
  main, ni se accede al respaldo personal.
- B5.01–05 implementadas. Intención manual/sugerida/revisión, prioridad
  compartida, pin, posición, selección completa, preview y asignación,
  rotación física, recomendación pura, agenda opcional, perfiles/excepciones,
  disposición de cierre, Inicio y metas de periodo. Refinamiento de feedback
  y términos de B4 incluido.
- 106/106 tests, 35 módulos, lint, generación, build/PWA local aprobados.
  Gate B5 extendido sobre 384/1280 con pruebas en navegador, capturas y axe.
  Primer CI 52404418314 aprobado sobre 4a403e4; 12 capturas revisadas. Se
  refinaron aviso de conflicto visible y acción de guardado, barra de navegación,
  segmentos y reducción de controles redundantes. CI 52405290645 aprobó B5;
  B4 falló por selector ambiguo al añadir aria-label a nav. Corregido selector
  por rol y acceso directo al aviso.
- Cierre B5.06: CI [52405938333](https://github.com/Badfriend20/backlog_quest/actions/runs/52405938333) aprobado sobre `dc2c420d177d3310116327f5ef48a64ea0e18355`, 106/106 pruebas,
  regresión B2/B3/B4/B5, artefacto 18096522462, revisión visual de las 12
  capturas B5 finales a 384/1280. Selección de 84 de 85, 83 compatibles y una
  excluida; privacidad, pin/posición, prioridad, recomendación, agenda/conflicto
  y exportación. No equivale a conformidad de toda la app ni a aceptación
  física. Bundle >500 kB (aviso Vite, build válido).
- Siguiente paso exacto: **B6.01–06, empezando B6.01**: reconciliar F01–F68,
  extensiones y AC con inventario, [B5_PLANNING.md](B5_PLANNING.md),
  [CONVERSION_MAP.md](CONVERSION_MAP.md), Q11/Q12. Documentar qué entra al corte
  y qué se difiere; solicitar/confirmar respaldo vigente de Alberto y las
  identidades físicas antes de convertir. No asumir que dos Ally son el mismo
  equipo. Probar import/export/corte/rollback y aceptar físicamente en main
  solo durante B6 acordado. No portar compatibilidad histórica automática.

## B6 — conversión privada completada, corte pendiente

- Base de recuperación verificada: `98371c84455c14642df323f62fb0dbc7bf7169ae`.
  Primer checkpoint remoto `3e16f536be23ef4b3e87d45710b1fe387ee34b39`.
  Se recuperó el trabajo que no estaba en Git; no se modificó main ni datos de producción.
- B6.01: matriz inicial de F01–F68 y extensiones en [B6_CONVERSION.md](B6_CONVERSION.md).
  Segundo checkpoint: Q07 confirmado por Alberto; núcleo en alcance, solo
  simulador, temporizador, gráficas/CSV/ICS, temas avanzados y portabilidad parcial
  diferidos. F04, F41, F45, F48, F50 (parte de preferencias), F53/F63 y F58
  avanzan con búsqueda/alta global, orden manual y arrastre, semana/aplazamiento,
  operaciones de espacio protegidas e índice de configuración. Domingo legacy
  0 remapeado a ISO 7 en conversor. Ver matriz actualizada. Checkpoint histórico previo al cierre; no se altera el respaldo vigente.
- Evidencia del segundo checkpoint B6.01: 110 pruebas de runtime y 5 de conversión,
  lint/tipos/arquitectura/build; `scripts/v5-b6-browser.mjs` local aprobado en
  Chromium 384×854 (puntero táctil CDP) y 1280×854 (ratón), con teclado, búsqueda
  y alta global, orden respetando pin, índice y preferencias, 200% sin overflow,
  descarga JSON previa y vaciado confirmado; recarga IndexedDB sin errores.
  El fixture solo usa datos sintéticos. Nuevo gate en CI para esta regresión;
  CI del checkpoint y gate integral B6.04 no se presuponen aprobados.
- B6.02 cerrada: conversor puntual externo, CLI dry-run/write y 5 pruebas sintéticas;
  no importador legacy dentro de v5. Q11 confirmada por Alberto para el respaldo vigente:
  identidad física, no retiro, prioridad discrepante y restricciones software/entorno.
  El plan confirmado queda en la auditoría privada, no en Git.
- B6.03 cerrada técnicamente: original íntegro comprobado por hash y round-trip 4.0.6;
  importación, exportación, relectura y conciliación por comandos v6. Salida y auditoría
  privadas creadas y guardadas mediante la biblioteca del usuario. 124 actividades, 127
  partes, 159 accesos, 49 ejecuciones, 46 créditos de actividad, 5 de parte, 124 filas,
  50 eventos y 11 presets conciliados; 10 registros pasan a 6 físicos, 9 plataformas.
  Cero excepciones pendientes y 10/10 asignaciones fijas compatibles. Restricciones
  confirmadas aplicadas solo a elegibilidad futura, sin reescribir hechos históricos.
  Sunday 0 → ISO 7 corregido.
- Reload real de B6.03: preview local del build aislado, Chromium headless a 384×854,
  importación por UI del archivo convertido, commit real IndexedDB, recarga de
  página, exportación por UI y comparación JSON exacta. Solicitudes externas
  bloqueadas; sin capturas privadas, sin CI ni publicación de datos. El ejecutable
  del entorno era un enlace roto; se usó binario Chromium 158.0.1 desde dependencia
  temporal fuera de repo. No es prueba física, ni gate completo B6.04.
- Validación local: `npm run validate:v5` aprobado, 106/106 tests de runtime + 5/5
  de conversión, lint, tipos, frontera de arquitectura (35 módulos), build/PWA.
  La primera regresión encontró una prueba B5 que cerraba con la fecha fija del
  28-12 pero iniciaba con el reloj real ya en el 29-12; se fija el reloj del
  test, no se altera la lógica de fechas del producto. Bundle 518.24 kB (147.35
  kB gzip), aviso de Vite ya existente. CI [52442565417](https://github.com/Badfriend20/backlog_quest/actions/runs/52442565417) aprobada sobre primer checkpoint 3e16f53 (regresión B2–B5 y 5 pruebas de conversión); revisión integral B6.04 aún pendiente.
- B6.04–06: pendientes. AC-27 evidencia técnica de conversión aprobada, no
  aceptación física/corte; AC-28 pendiente. No se publica ni cambia main.
- **B6.01 cerrada técnicamente (29-12-2026)**: matriz por F01–F68 y evidencia
  en [B6_RECONCILIATION.md](B6_RECONCILIATION.md). Se implementaron los núcleos
  restantes; solo los diferimientos Q07 confirmados, F67/F68 fuera según D02/D24.
  118/118 pruebas runtime + 5/5 conversión, lint/tipos/arquitectura/build/PWA;
  regresión B6 y conciliación nueva 384/1280 local aprobadas.
  Gate remoto completo [52474626956](https://github.com/Badfriend20/backlog_quest/actions/runs/52474626956) verde sobre `37d0eb941207ee303de7d31efa718f561164834d`; CI B2–B5 y B6.01. Historial por hechos
  y recursos físicos, relaciones atómicas, corrección de ejecución, plantillas,
  portadas, navegación, carga estimada, configuración reutilizable, privacidad y
  recuperación. La revisión integral de AC y física sigue sin aprobarse.
  JS inicial 490,32 kB/142,07 gzip, precache 572,32 KiB: por encima del
  presupuesto crudo/shell; optimizar y medir en B6.04. No hay datos privados en CI.
- Próxima tarea exacta al cerrar B6.01: **B6.04**, gate integral AC de corte, accesibilidad,
  rendimiento, regresión móvil/escritorio y revisión de evidencia/capturas; Q12
  estrategia de preview/corte y aceptación física. B6.05 prepara rollback;
  B6.06 solo tras aprobación del corte. Si cambia el respaldo, repetir
  B6.02/03 con el plan privado revisado. No empezar B6.05 o publicar sin acuerdo.

## Riesgos y pendientes transversales

- Q11: no asumir que equipos que comparten modelo/nombre son el mismo físico o que
  un dispositivo va a venderse. Confirmar último respaldo previo a conversión; no
  mezclar historial de máquinas distintas. Los casos de recorrido sin fechas o
  progreso desconocido deben conservar ausencia, no inventar valores.
- Q07/F Ext.: diferimientos avanzados concretos acordados; comprobar equivalencias del núcleo
  B6 y preservar hechos/configuración útil. Gate visual D32 aprobado en B3. Q12: la aceptación en el móvil normalmente requiere main; no prometer una
  preview que no existe. Elegir estrategia segura de revisión/corte y rollback.
- Pruebas físicas de 4.0.6 aún pendientes; no trasladar su estado a 5.0 ni basarse en
  ellas para aceptar la reconstrucción. No hay datos privados en este paquete ni se alteraron.
- Acuerdos de no compatibilidad: no migrar automáticamente. El formato vigente solo
  en runtime nuevo. Cualquier conversión real ocurre en B6, copia fuera del repositorio.

## Registro y protocolo de checkpoint

Por cada bloque/tarea interrumpida registrar:

- fecha local, rama y HEAD/base consultada (el commit del checkpoint se verifica desde git);
- tareas IDs completadas, en progreso, bloqueadas y pendientes, archivos y decisiones
  actualizados; si la tarea cambió, motivo y nuevo ID/criterio;
- comandos/resultados, CI, navegador/visual, datos sintéticos y evidencia, limitaciones,
  aceptación física pendiente y errores conocidos (sin datos privados);
- próxima tarea exacta en ROADMAP y recursos a leer, preguntas que necesitan respuesta;
- estado del árbol y confirmación de subida remota; no dejar el único avance en chat.

No editar un bloque cerrado sin anotar reapertura; no declarar verificado sin comprobar.
No promover runtime nuevo a main por cerrar una etapa. Mantener la primera copia del
paquete en main como punto de descubrimiento; en adelante PROGRESS de
`transformation/v5` es autoridad y main solo se actualiza por mantenimiento de 4.0.6
o para el corte acordado.

### Validación y checkpoint B0

- Inventario reconciliado: 68 capacidades (17 conservar, 40 rediseñar, 9 fusionar,
  2 retirar); 54 de corte, 12 extensiones por decidir, 2 mecanismos fuera. 16 hallazgos,
  30 criterios AC (todos pendientes para 5.0) y 43 tareas B0–B6 (6 B0 cerradas,
  37 pendientes). Ocho documentos de transformación; enlaces Markdown locales e IDs
  consecutivos de capacidades/hallazgos/casos/cuestionamientos comprobados.
- `npm run validate` aprobado en la base 4.0.6: formato, lint, texto, 278/278 tests
  (59 archivos), arquitectura, TypeScript, build y PWA/check:pages; asset de entrada
  `assets/index-CJ52UtD0.js` coincide con el de la publicación 4.0.6.
- Auditoría privada local v5 de referencia: formato e integridad y round-trip exacto;
  el archivo original no se modificó. Cero cambios del runtime, JSON de ejemplo,
  dependencias, claves de storage, versión o configuración de despliegue. No se
  realizaron pruebas nuevas en navegador físico; son de implementación futura.
- Checkpoint documental: commit que contiene esta revisión de PROGRESS, accesible
  en `transformation/v5`; la primera copia de docs y AGENTS se deja también en main
  para redescubrir la rama. Confirmar publicación leyendo el ref remoto, nunca por
  el estado de este texto aislado. No se publica 5.0; 4.0.6 sigue operativa.
- Siguiente bloque: **B1.01**, no iniciar implementación antes de B1/B2.

## B6.04 · gate integral local
[B6_GATE.md](B6_GATE.md) contiene 30 AC, resultados y límites. Se separan chunks
lazy precacheados; JS inicial 429,93 KiB raw / 127,05 gzip, shell 468,69,
offline completo 577,27 KiB; nuevo límite explícito offline 600 KiB, shell e
inicial intactos. 118+5 pruebas, format/lint/types/arquitectura/build aprobados.
Chromium 360/384/412/768/1280, 6 temas, 71 capturas sintéticas, axe y 200%,
benchmark de 1.000 juegos relacionales, y actualización real entre dos builds.
Round-trip privado y dry-run repetidos sin cambiar los respaldos. No main ni release.
CI [52560556272](https://github.com/Badfriend20/backlog_quest/actions/runs/52560556272) aprobada sobre b766561 (gate B2–B6 completo); todas las regresiones locales también verdes. Siguiente: resolver Q12 y preparar B6.05
sin publicación, luego B6.06 solo con corte aprobado. Aceptación física pendiente.

## B6.05 · preparación (en curso, no se ha aprobado corte)
[B6_RELEASE.md](B6_RELEASE.md): metadata de release y allowlist, ensayo local
v4→v5→v4→v5 con dos builds y ambos almacenes intactos; se deshabilitaron
service workers para aislar la prueba de persistencia porque la activación
legacy no alcanzó estado activo en servidor local. No sustituye el gate
de instalación física. Mantener versión alpha.5 y deploy de main intactos.
CI de preparación [52562378514](https://github.com/Badfriend20/backlog_quest/actions/runs/52562378514) aprobada sobre c5ec972; incluye gates B2–B6 y ensayo de almacenamiento. Próximo: resolver Q12/preview seguro y
acordar respaldo final y rollback antes de cierre técnico y corte B6.06.
Diagnóstico adicional B6.05: worker 4.0.6 activo bajo Vite preview directo
pero sin cliente controlado tras reload/reapertura en Chromium local; el
ensayo de cruce con SW no concluyó. No se altera legacy ni se extrapola a
teléfono. El gate de almacenamiento y actualización entre builds v5 sí pasó.

## B6.06 · corte directo autorizado
Alberto confirmó que no tiene posibilidad de probar previamente; solicita main tras gate técnico. Q12 resuelta. Rama rollback/4.0.6-pre-v5 preserva fadad1f13ac2669a5efd2f2840cdc236e968ae9c. Se prepara 5.0.0 oficial y workflow Pages solo dist-v5, con hashes HTTP y Chromium de producción sintético. El respaldo privado vigente permanece intacto, sin un archivo posterior facilitado. Próximo: verificar candidato local y CI, avanzar main sin force/ref ajeno, verificar Pages y registrar comprobación; aceptación física fuera del gate por aprobación explícita. No inventar verificación de worker legacy instalado.

Validación local candidato 5.0.0: 118+5 pruebas, lint/formato/types/arquitectura, build y presupuesto (429,93/127,04/468,75/577,34 KiB); build legacy y verificador, ensayo storage y nueva actualización v5 real; 29 archivos HTTP SHA-256 en ruta /backlog_quest/ y Chromium nuevo online/offline con export sintético exacto. Round-trip del respaldo privado vigente repetido con la versión 5.0.0, original y salida intactos y peticiones externas bloqueadas. CI candidata pendiente.

## Cierre B6.06 · publicación 5.0.0
- CI del candidato [52566021776](https://github.com/Badfriend20/backlog_quest/actions/runs/52566021776) verde sobre `04236eab5340d58ad4ccb05772958e2399620bdd`, regresiones B2–B6, ensayo legacy, 118+5 pruebas. Main avanzó fast-forward desde fadad1f13ac2669a5efd2f2840cdc236e968ae9c al mismo commit, sin force.
- Pages [52566752957](https://github.com/Badfriend20/backlog_quest/actions/runs/52566752957): build/deploy/verify correctos; [sitio 5.0.0](https://badfriend20.github.io/backlog_quest/). Verify job 162649200468: 29 ficheros coinciden SHA-256, Chromium fresco confirma 5.0.0, SW activo, reload offline, vistas lazy y JSON sintético idéntico.
- Rollback/4.0.6-pre-v5 preserva el commit anterior; se reconstruyó y comparó el árbol de recuperación (770756033eae6c42858d25585a3ae3c0cd1db9c7, cero diferencias de ficheros frente al estable). No se ejecutó rollback.
- Último respaldo privado v6 ya entregado y validado; no se publicaron respaldos ni se cambiaron datos reales. El runtime no migra automáticamente localStorage antiguo; importar v6 por Configuración. Aceptación física de Alberto no disponible por acuerdo Q12, cruce desde SW legacy instalado no demostrado. AC-28 técnico/publicación aprobado; parte física no aprobada ni exigida como entrada a corte.
- Siguiente: mantenimiento normal en main si Alberto lo solicita; extensiones avanzadas Q07 quedan fuera de 5.0 y se planifican únicamente por nueva petición. Esta revisión documental no altera ningún artefacto desplegado ([skip ci]).

## Mantenimiento 5.0.1 · propuesta A en Continuar (29-12-2026)

Alberto eligió la propuesta A únicamente en Continuar. Se extraen ActivityIdentity y ActivityCover, identidad visual sin acciones de negocio; usa portada del registro (coverSource), proporción 2:3, placeholder reservado y carga lazy con transición al cargar, fallback si falta/falla. No se cambia prioridad, ejecución, datos ni visibilidad privada. Biblioteca/catálogos/detalle y las demás vistas mantienen código y diseño, sin refactorizar aún. La imagen se contiene para conservar la portada incluso si es horizontal. Se prepara 5.0.1 en rama feature/continue-cover, con gate automático y prueba Chromium de portada válida/ausente/fallida, títulos largos, escala, privacidad y acciones; pendiente integración y publicación. La revisión visual de Alberto definirá el siguiente uso transversal.

Validación local del candidato: `npm run validate` (118+5 pruebas, lint, tipado, arquitectura, build, metadatos y presupuestos) y Chromium con fixture sintético a 360/384/768 px, 200% de texto a 384 px, estados de imagen, privacidad, prioridad y navegación de ejecución aprobados. Sin cambios en schema 6, almacenamiento ni respaldo. Pendiente CI del candidato.

- CI del candidato [52578887011](https://github.com/Badfriend20/backlog_quest/actions/runs/52578887011) aprobada sobre `a10353db8935a937f5697ec05323e4ca5ceb4b59`, incluido gate de portadas (360/384/768 px, escala 200%). PR [#22](https://github.com/Badfriend20/backlog_quest/pull/22) integrada en main `240efcdbf4addad128fcc712da1cf3c41a24d5d2`, árbol idéntico al candidato.
- Pages [52579752949](https://github.com/Badfriend20/backlog_quest/actions/runs/52579752949): build/deploy aprobados; 28 archivos publicados coinciden SHA-256. Primer verify agotó 30 s esperando controlador SW tras reload (job 162694520991); reintento sin cambios aprobado (job 162695708716): versión correcta, SW activo, rutas lazy y reload offline, JSON sintético idéntico. Disponible en [Backlog Quest](https://badfriend20.github.io/backlog_quest/).
- Pendiente únicamente la opinión visual de Alberto sobre el tamaño/posición de la portada para decidir sus siguientes usos; no se requiere prueba física como prerrequisito. Sin cambios funcionales en otras vistas. Esta actualización documental no altera el artefacto publicado ([skip ci]).

## Mantenimiento 5.0.2 · propuesta B en Continuar (29-12-2026)

Alberto revisó la A en producción y solicitó la propuesta B para aprovechar mejor el espacio. Se conserva ActivityCover y ActivityIdentity con un slot visual opcional, portada lateral 2:3 de hasta 104 px junto a título, estado y prioridad; acción principal debajo a ancho completo. Prioridad vuelve a ancho completo en pantallas muy estrechas y texto ampliado móvil. Cambio acotado a Inicio → Continuar, sin tocar modelo, portada existente, datos, privacidad, acciones ni otras vistas. Validación proporcional: npm run validate, prueba de navegador de Continuar y verificación pública; sin repetir localmente los gates históricos B2–B6. Pendiente verificación e integración.

Validación local del candidato: `npm run validate` aprobada (118+5 pruebas, formato, lint, tipado, arquitectura, build y presupuestos); Chromium específico Continuar aprobado a 320/360/384/768 px y 200% de texto a 384 px, estados de portada, privacidad, títulos largos, selector, navegación y tamaños táctiles. Comparando la captura sintética a 360 px, el panel de tres tarjetas pasó de 976 a 873 px en el mismo fixture. Se integra por fast-forward verificando el árbol de la rama candidata; sin repetir el gate histórico completo, que permanece disponible para cambios transversales.

- Candidato verificado localmente y remoto `feature/continue-cover-b` (`5daec9bb6be4ed667c0f6af8e946bb18dd34b685`), árbol igual al validado; main avanzó fast-forward sin force. Pages [52582145706](https://github.com/Badfriend20/backlog_quest/actions/runs/52582145706): build, deploy y verify aprobados tras reintentar únicamente verify. 28 archivos coinciden SHA-256; Chromium fresco confirma versión, SW, rutas lazy, reload offline y exportación JSON idéntica. Primer verify (162702735982) agotó 30 s en la espera de controlador SW tras reload, igual que 5.0.1; reintento (162703852021) aprobado sin cambios. Pendiente investigar la espera intermitente del chequeo público si se optimiza el pipeline; no se modificó SW ni flujo de actualización en esta versión.
- [Sitio publicado](https://badfriend20.github.io/backlog_quest/): 5.0.2. Pendiente opinión visual de Alberto; resto de vistas sin cambios. Checkpoint documental, no modifica artefactos desplegados ([skip ci]).

## Mantenimiento 5.0.3 · portada en Próximos y Sugerida (29-12-2026)

Alberto aprobó la propuesta en Próximos y el alcance transversal de SuggestedCard para Lista → Sugerida. Se reutiliza ActivityIdentity con portada existente, título, contexto y accesorio InlinePriority; se mantienen motivos y movimientos desplegables, acción principal a ancho completo y secundarias equitativas. En anchos estrechos y texto ampliado se conserva el fallback de prioridad a ancho completo. No se cambia la Lista manual, Continuar, datos, reglas de rotación, orden ni acciones. Pendiente validación proporcional específica de ambas vistas y publicación.

Validación local del candidato: npm run validate (118+5 pruebas, formato, lint, tipado, arquitectura, build, presupuestos y artefacto v6); prueba específica Chromium en Inicio y Lista → Sugerida a 320/384/768 px y 200% de texto a 384 px. Portada válida/ausente/fallida, privacidad, contexto, selector persistente al cambiar vista, motivos, movimientos desplegables, preparar con contexto, detalle, aplazamiento que elimina la sugerencia en ambas vistas, objetivos táctiles y cero overflow aprobados. Lista manual sin ActivityIdentity; gate añadido a validación de navegador. Se integra por fast-forward verificando el árbol de la rama candidata y se verifica el despliegue público.

- Candidato `feature/suggested-cover` (`7ca2a33432c8454940c2bae39f2ada29d40fa9b5`) validado localmente, árbol remoto idéntico y main integrado por fast-forward. Pages [52589918578](https://github.com/Badfriend20/backlog_quest/actions/runs/52589918578): build, deploy y verify aprobados; 28 archivos publicados SHA-256 coincidentes. Primer verify (162729280273) agotó 30 s esperando controlador SW tras reload; reintento (162730320780) aprobó versión, SW, lazy routes, reload offline y JSON sintético idéntico. Se conserva el seguimiento de esta incidencia repetida tras publicación (5.0.1, 5.0.2, 5.0.3); no se modificó el SW.
- [Sitio 5.0.3](https://badfriend20.github.io/backlog_quest/) disponible. Alberto aprobó visualmente el diseño previo de Continuar 5.0.2 y autorizó ambas vistas de sugerencias; pendiente su opinión visual sobre la 5.0.3. Checkpoint documental, sin alteración de artefactos ([skip ci]).

## Mantenimiento 5.0.4 · tarjeta transversal (29-12-2026)

Alberto aprobó extraer ActivityCardBase como única fuente visual para Continuar, Próximos, Manual, Sugerida y Revisión. El shell compone ActivityIdentity, slots de controles/acción de contexto/utilidad, contenido y acciones principales/secundarias. Cada caller conserva lógica y callbacks; Manual/Revisión usan la portada existente, posición e intención, prioridad, asignación, arrastre o selección y Organizar. También se alinea el subconjunto de ejecuciones planificadas dentro de Continuar sin añadir controles de prioridad nuevos. Biblioteca/Plan y otras vistas quedan fuera de esta extracción. Sin cambios en modelo o datos, pendiente validación de presentación y acciones.

Validación local: npm run validate (118+5 pruebas, formato, lint, tipado, arquitectura, build y presupuestos); gates Continuar (320/360/384/768, texto 200%) y tarjetas compartidas (320/384/768, texto 200% en Inicio, Manual, Sugerida, Revisión) aprobados. Se prueba la misma superficie, radio, padding y gap; portadas válida/ausente/fallida, prioridad persistente, acciones, contexto, checkboxes, visibilidad y no overflow. B5 aprobado en 384/1280 (puestos fijos, movimientos, selección 84, asignación, ranking, agenda, exportación y axe); B6.01 aprobado en 384/1280 (arrastre táctil y mouse, teclado, orden y controles). Ajuste del launcher Chromium local de B6 sin afectar CI. Candidato por fast-forward y prueba pública, no se repiten todos los gates históricos.

- Candidato `feature/shared-activity-card` (`170ea1a908139f580d15ee4be0cedf628a47c62d`) validado localmente y árbol remoto idéntico; main fast-forward sin force. Pages [52618259605](https://github.com/Badfriend20/backlog_quest/actions/runs/52618259605): build y deploy aprobados, 28 archivos SHA-256 correctos en los tres intentos. Verify público de navegador falló en los jobs 162826661472, 162827699310 y 162828560298; mismo timeout de controlador SW tras reload antes de activar offline. No se declara aprobada esa verificación. La prueba idéntica contra preview local de 5.0.4 aprobó versión, SW, reload offline, rutas lazy y JSON exacto. Incidencia recurrente desde 5.0.1 y no resuelta con los dos reintentos de esta versión; investigar disponibilidad/controlador SW en Pages, independientemente de esta extracción visual. No se cambió SW ni flujo de actualización.
- [Sitio 5.0.4](https://badfriend20.github.io/backlog_quest/) desplegado y verificado por HTTP; pendiente revisión visual de Alberto y diagnóstico de la prueba pública offline. Checkpoint documental, sin alteración de artefactos ([skip ci]).

## Mantenimiento 5.0.5 · portada en Plan (29-12-2026)

Alberto solicita extender las imágenes a Plan y acotar la investigación del chequeo público del service worker. En curso e Historial (incluidos créditos agregados) pasan a ActivityCardBase; Agenda presenta portada, título, franja y estimación en la misma tarjeta con acción Abrir ejecución. Se conservan filtros, privacidad, prioridad donde ya existía, contexto, snapshots, datos y contrato v6. Biblioteca y demás pantallas no cambian. Se agrega gate específico de Plan al workflow de transformación y se adapta el gate B5.

La prueba publicada comprueba el controlador activado tras recarga ordinaria y, si es necesario, navegación nueva y recarga de ese cliente dentro del mismo contexto después de instalar el worker, con tres esperas máximas de 5 s, para no depender de una única recarga del documento instalador. Si falla, imprime URL/scope/estado/script/controlador y origen de respuesta, con espera acotada. Se mantienen todas las aserciones de versión, control SW, recarga offline, rutas y JSON exacto; SW de producción y aplicación manual de actualizaciones sin cambios. No se presupone resuelta la incidencia pública hasta observar el resultado.

Validación local: npm run validate aprobado (118 pruebas y 5 del conversor, tipado, formato, lint, arquitectura, build y presupuesto); tras el ajuste final de la prueba publicada, formato y lint específicos aprobados. Chromium Plan a 320/384/768 px y texto 200% a 384 px: portadas válida/faltante/fallida, historial y snapshot, privacidad, prioridad, agenda, acciones, geometría sin overflow y actividades exportadas idénticas salvo prioridad cambiada en la prueba. B5 a 384/1280 px aprobado (orden, selección, contexto, ranking, agenda y exportación). Primer ensayo de nueva pestaña aislada reprodujo el fallo de control activo; el smoke final con navegaciones acotadas pasó localmente versión, SW activo, recarga offline, rutas lazy y JSON exacto. Candidato a integrar tras verificación de árbol; resultado de Pages pendiente.

- Candidato `feature/plan-cover` (`95b913e7d1d500b57da9ede0a6474b1de98ba60c`), árbol remoto igual al validado, main fast-forward sin force. Pages [52621553795](https://github.com/Badfriend20/backlog_quest/actions/runs/52621553795): build (162837092551), deploy (162837875712) y verify (162838173684) aprobados en el primer intento. Verificación pública de hashes, Chromium fresco, versión, SW controlador, recarga offline, rutas lazy y exportación JSON idéntica aprobadas. Se cierra el incidente del smoke de esta versión; sin afirmar una causa definitiva de los fallos anteriores ni garantizar que jamás se repitan. No se cambió el worker ni sus políticas de actualización.
- [Sitio 5.0.5](https://badfriend20.github.io/backlog_quest/) disponible y verificado. Pendiente solamente opinión visual de Alberto. Checkpoint documental, sin modificar artefactos publicados ([skip ci]).

## Mantenimiento 5.0.6 · agregar ejecución anterior (29-12-2026)

Alberto aprueba el acceso directo **Agregar ejecución anterior** en el detalle del elemento de Biblioteca, en Ejecuciones. Se reutiliza NewRunEditor en modo cerrado por defecto, resultado Terminada, ámbito completo o parte, contexto y fechas conocidos opcionales. También se añade la elección de crédito histórico a la ruta existente «Registrar algo que ya ocurrió». Si hay créditos históricos disponibles para el ámbito, la persona elige explícitamente si usa una terminación del elemento completo, de la parte, ambos solo cuando corresponden al mismo hecho, o un registro no contabilizado; no hay consumo automático. El crédito de resultado se ajusta y bloquea al elegir uno existente para preservar las cifras. La transferencia y la nueva ejecución se guardan en una sola transacción validada, se rechazan selecciones agotadas o incompatibles, se preservan otros hechos históricos, sesiones, ejecuciones y cola. No se modifica automáticamente ningún respaldo personal. Contrato v6 sin cambios; tests con fixtures sintéticos.

Validación local: npm run validate aprobado (121 pruebas y 5 del conversor, formato, lint, tipado, arquitectura, build y presupuesto). Gate nuevo Chromium a 320/384/768 px aprobado: dos ejecuciones iniciales, tercera cerrada con crédito de juego ya existente (1 terminación permanece, 1 terminación de campaña nueva), fechas opcionales sin inventar, otra ejecución de DLC como crédito de parte independiente, exportación conserva las ejecuciones anteriores, sesiones y cola. Reconciliación B6.01 a 384/1280 aprobada; se retira single-process del launcher Chromium local, sin afectar CI. Capturas revisadas y acortados textos de selección para móvil; formato/lint específicos aprobados. Se integra por fast-forward tras verificar árbol. Pages pendiente.

- Candidato `feature/previous-execution` (`77402cce05a41a4babbf8950994abbd370c86517`), mismo árbol que el validado, main fast-forward sin force. Último build local y gate Playwright 320/384/768 con textos finales aprobados. Pages [52631057754](https://github.com/Badfriend20/backlog_quest/actions/runs/52631057754): build (162869261791), deploy (162870096497) y verify (162870281505) aprobados en el primer intento; versión/hashes, Chromium fresco, SW, recarga offline y exportación exacta. No se modificó ni publicó el respaldo personal.
- [Sitio 5.0.6](https://badfriend20.github.io/backlog_quest/) disponible y verificado. Alberto puede asociar la terminación anterior del juego a Campaña principal sin duplicar el total; queda su operación manual en el espacio local, no una migración pendiente. Checkpoint documental ([skip ci]).
