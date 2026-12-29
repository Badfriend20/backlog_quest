# Decisiones y cuestiones abiertas

Registro vivo. Una decisión aprobada por Alberto se distingue de una dirección de
diseño adoptada para investigar. Actualizar con fecha, motivo, implicaciones, bloques
afectados y referencia a criterios de aceptación; si se reemplaza, conservar trazabilidad
y señalar la sucesora. No inventar confirmaciones.

## Confirmadas por conversación

| ID  | Fecha         | Decisión                                                                                                                               | Implicación                                                                                                                           |
| --- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| D01 | 2026-12-24/25 | Único usuario y desarrollador; no mantener compatibilidad retroactiva ni migrador en runtime                                           | Adoptar mejor esquema; transformar último respaldo una vez fuera de la app, preservar hechos y consultar ambigüedades                 |
| D02 | 2026-12-28    | Rehacer aplicación desde cero, incluyendo modelo y JSON, después de dos renovaciones; retomar UI que gusta y corregir inconsistencias  | Construcción nueva (objetivo 5.0), no refactor incremental de 4.0.6 ni trasplantar pantallas/controladores/modelo legado completo     |
| D03 | 2026-12-28    | Mantener genérico para distintos espacios; identidad visual e intenciones actuales                                                     | Perfiles de uso diseñados desde el principio, no tema superficial sobre esquema exclusivo de gaming                                   |
| D04 | 2026-12-28    | Avanzar bloque 0 y dejar carpeta transformation con seguimiento detallado que sobreviva al chat                                        | Checkpoint persistente por bloque, todos los pendientes, router en AGENTS, evidencia, siguiente tarea e indicación de rama            |
| D05 | 2026-12-27/28 | Administración de prioridad, asignación futura, rotación y fijación sin agregar ruido; problema de recursos duplicados y 85 relaciones | Preservar esas intenciones en versión nueva; distinguir identidad física/entorno y diseñar operaciones en lote, no forzar Edición × N |
| D06 | 2026-12-28    | Dirección de reconstrucción aceptada: trabajo en rama nueva y corte solo al concluir; app anterior sigue operativa                     | Mantener main 4.0.6 funcional, no introducir nueva app parcial en producción; documentación puede entrar a main sin cambio de runtime |

## Direcciones de trabajo de B0 (a concretar en B1–B3)

- **D07:** actividad mínima sin hijos/catalogación artificial; lista futura opcional. Separar
  contexto disponible de uso real. Actividad/prioridad, recurso/prioridad de uso y
  ejecución/estado son conceptos únicos.
- **D08:** plataforma/acceso/recurso/entorno no se confunden. Compatibilidades reutilizables,
  excepciones explícitas y selección comprensible, no 466 relaciones manuales por defecto;
  no convertir compatibilidad histórica ambigua en afirmación falsa.
- **D09:** misión/agenda/historial/métricas son consultas sobre ejecución, no tablas
  mutables paralelas. Conservación de ámbitos, progreso, terminaciones explícitas y
  snapshots; registrar pasado sin inventar tiempo, fechas o contenido.
- **D10:** fusión de una identidad duplicada y transferencia a otra identidad son distintas.
  Referencias futuras, históricas y derivadas deben presentarse por separado.
  Retirar excluye nuevas sugerencias y conserva historia. Confirmación y recuperación
  según impacto, sin bloquear solo por uso histórico.
- **D11:** perfiles configuran capacidades y vocabulario; UI contextual, relaciones opcionales,
  espacios aislados, presets de ejemplo separados. No motor de plugins por si acaso.
- **D12:** navegación actual como punto de partida, componentes de identidad visual como
  candidatos a reaprovechar; diseño de tarjetas, selects, estados, feedback común y 44 px
  se valida en B2, no congelar el layout anterior.
- **D13:** local-first/PWA sin cuentas/backend, storage elegido por transacciones y recuperación.
  Una fuente de verdad, estado efímero separado, todos los comandos persistentes validan
  y confirman la escritura. Recomendaciones puras sin reordenamiento automático.
- **D14:** ruta `transformation/v5`, objetivo app 5.0 y candidato schema 6; nombre/versión
  exacta del formato se decide en B1. Documentos de la transformación son extraídos y
  mantenidos como nueva fuente de trabajo; docs viejos, fuentes y pruebas como referencia.
- **D15:** clasificación 68 capacidades; extensiones no deben duplicar producto por acumulación.
  Resolver explícitamente cada Ext. antes del corte; datos reales se preservan aunque
  se difiera la UI. No prometer traslado exacto de preferencias sin análisis.

## Decisiones de diseño adoptadas en B1 (28-12-2026)

Son decisiones técnicas y funcionales de la especificación, derivadas de D01–D15;
no se presentan como aprobación explícita de todos los detalles por Alberto. Si B2/B3
revela un diseño mejor, registrar la sustitución, actualizar ejemplos y validar de nuevo.

| ID  | Diseño vigente                                                                                                                                                                              | Motivo y verificación                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| D16 | v6: un documento canónico por espacio, paquete de espacios íntegros explícito, sin espejo de runtime                                                                                        | Q06; [contrato JSON](DATA_SCHEMA.md), ejemplo vacío y bundle                                   |
| D17 | Alta mínima de actividad; partes/accesos/entornos/execution/agenda opcionales; presets de capacidades sugeridos                                                                             | Q01/Q06/Q07; [modelo](DOMAIN_MODEL.md), todos los perfiles                                     |
| D18 | Gate/fecha/dependencia, estado del acceso, intención de cola y estado de ejecución independientes; outcome + credit                                                                         | Q01/Q02; terminaciones históricas conocidas sin partida inventada, sin crédito global inferido |
| D19 | Cuatro prioridades ordinales (critical/high/normal/low), etiquetas personalizables; prioridad de recurso independiente; pin guarda orden frente a reordenamientos, compacta al retirar fila | Q02; cola sintética, sin fórmula B5 ni posición duplicada                                      |
| D20 | Equipo físico distinto de entorno; acceso distinto de plataforma; reglas por defecto y excepción, deny en empate, unknown/no aplica explícitos                                              | Q03; 15 casos de compatibilidad, ejemplo gaming; no combinatoria por licencia                  |
| D21 | Ejecución con contexto actual/snapshot y segmentos previos; corregir hecho vs cambio real; sesiones con datos realmente conocidos                                                           | Q04; no afirmar progreso compartido ni fecha si no consta                                      |
| D22 | Fusionar identidad duplicada, transferir futuro, retirar y eliminar son comandos distintos con preview/confirmación/recuperación; historia de otro equipo intacta                           | Q05; ejemplos antes/después, [contratos de comando](COMMANDS.md)                               |
| D23 | Configuración portable y capacidades separadas de UI efímera, campos tipados y datos opcionales; validar estructura + semántica antes de publicar                                           | Q06/Q07; contratos I01–I20; UI de extensiones no aprobada aún                                  |
| D24 | Conversión solo puntual de último respaldo con informe por campo y decisiones de identidad; no migrador ni import de contrato anterior                                                      | [CONVERSION_MAP](CONVERSION_MAP.md), Q11/Q12 B6                                                |

## Decisiones de diseño adoptadas en B2 (28-12-2026)

Propuestas concretadas, no aprobaciones físicas ni confirmación explícita de
cada decisión por Alberto. Conservar identidad visual; sustituir elecciones si
los prototipos/runtime o feedback revelan alternativa mejor.

| ID  | Diseño vigente                                                                                                                                                                                           | Evidencia                                                            |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| D25 | Navegación Inicio/Lista/Biblioteca/Plan/Más en gaming, Lista condicional por capability y Plan→En curso si no planifica; header único y selector de espacio                                              | UX-01/02, demo genérico                                              |
| D26 | Alta mínima por nombre y detalle único con secciones opcionales, altas contextuales en draft, crear una plataforma junto a acceso sin dispositivo obligatorio                                            | UX-02/03; test alta/cancelar                                         |
| D27 | Ejecución con selector por contexto y regla heredada visible; error accionable, opción de sin registro, confirmar excepción y continuidad explícita; separar cambiar de corregir                         | UX-04/05; test incompatibilidad/segmento/resultado                   |
| D28 | Lista normal compacta, posición abre hoja de orden/pin; prioridad inline común; hoja asignación y modo Revisar con selección de todos los resultados, orden de revisión no cambia cola                   | UX-06; tests pin y 85 selección                                      |
| D29 | Catálogos por identidad, entornos como atributo del recurso, prioridad propia, Administrar relaciones con cuatro verbos y preview de clases                                                              | UX-07; tests fusión/transferir/retirar                               |
| D30 | Paleta semántica Midnight y clara, botones 44 px, status badge no interactivo, priority control consistente, componentes y tokens únicos; tarjetas abren detalle sin botón repetido                      | DESIGN_SYSTEM, 32 pares de contraste, prototipo                      |
| D31 | Q07: alcance inicial de las 12 extensiones clasificado en USER_FLOWS §5; conservar hechos, diferir editor/simulador/temporizador/export avanzados hasta valor confirmado, no descartarlos implícitamente | Tabla F02/F15/F16/F17/F36–38/F46/F49/F50/F56/F61; B6 confirma        |
| D32 | Cerrar B2 como especificación y prototipo DOM; trasladar gate de navegador real a B3.03/B3.06 (binario local ausente) y aceptación física B6, sin declarar AC visual aprobado                            | VERIFICATION.md, runner real preparado; límite de ambiente explícito |

## Resolución y pendientes

| ID  | Resolver en                                                        | Decisión pendiente / criterio                                                                                                                                                                              |
| --- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q01 | B1 · resuelta                                                      | Resuelta en diseño D17/D18: scope, resultado y crédito; agregados históricos explícitos.                                                                                                                   |
| Q02 | B1 · resuelta                                                      | Resuelta en D18/D19: estados independientes, prioridad ordinal, orden/pin.                                                                                                                                 |
| Q03 | B1 · resuelta                                                      | Resuelta en D20: identidades, políticas y cuatro resultados de compatibilidad.                                                                                                                             |
| Q04 | B1 · resuelta                                                      | Resuelta en D21: segmentos, snapshots, sesiones y corrección deliberada.                                                                                                                                   |
| Q05 | B1 · resuelta                                                      | Resuelta en D22: semántica de identidad, transferencia, retiro y transacción.                                                                                                                              |
| Q06 | B1 · resuelta                                                      | Resuelta en D16/D17/D23/D24: contrato, espacio, ID, portabilidad e integridad.                                                                                                                             |
| Q07 | Alcance de diferimiento confirmado en B6; núcleo en reconciliación | 12 extensiones clasificadas en USER_FLOWS §5; B6 confirma diferimientos con Alberto. Portabilidad selectiva y datos no se pierden por diferir UI.                                                          |
| Q08 | B2 resuelta en diseño                                              | D25–D30; UX-01–07, sistema visual y prototipo; layout/aceptación pendiente según D32.                                                                                                                      |
| Q09 | B3                                                                 | Elegir tecnologías de persistencia (incl. transacción, concurrencia de pestañas, cuota y backup), store, estructura modular, pipeline de validación y vía de revisión previa compatible con Pages y móvil. |
| Q10 | B5 · resuelta                                                      | Fórmula, pesos y explicación de ranking, deuda y diversidad; usando pruebas de uso real, preferencias y reglas de bloqueo, sin copiar números actuales por contrato.                                       |
| Q11 | B6 · resuelta para el respaldo vigente                             | Identidades físicas, prioridades, no retiro y restricciones por entorno confirmados por Alberto; conversión y auditoría privadas. Revalidar si se cambia el respaldo.                                      |
| Q12 | B6                                                                 | Corte de claves y recuperación previa, estrategia de rollback, validación del último JSON convertido, revisión móvil y aceptación de diferencias antes de publicar.                                        |

Q01–Q06 están resueltas a nivel de especificación, no de implementación. Q07–Q08 resueltas a nivel de diseño con alcance y límites explícitos;
implementación y aceptación pendientes. Q09 resuelta a nivel de arquitectura B3; Q10 resuelta y validada en B5; Q11–Q12 entonces pendientes (Q11 resuelta en checkpoint B6 para respaldo vigente). Q11 depende de datos finales y no bloquea
el diseño neutral del modelo. No se ha decidido qué máquina física se fusionará
o retirará ni se ha cambiado ningún dato de Alberto.

## Decisiones B3 (implementación)

| ID  | Decisión                                                                                                                                                                                       | Evidencia / límite                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| D33 | React/TS/Vite, CSS tokens, AJV 8 y tipos generados; nuevos directorios y scripts                                                                                                               | ARCHITECTURE, Q09; no dependencia hacia código legacy                                                                       |
| D34 | IDB por espacio con revisión global CAS y snapshot anterior                                                                                                                                    | Tests de contrato + IDB, CAS, cuota simulada y recuperación real CI                                                         |
| D35 | Sólo v6, vista previa explícita, copia regenerada, reemplazo confirmado                                                                                                                        | Comandos y pruebas con fixtures; no convertir respaldo privado                                                              |
| D36 | PWA y CI separados; no usar scope de producción para preview                                                                                                                                   | CI/navegador reales y offline aprobados; Q12 y actualización física B6                                                      |
| D37 | Gate B3 aprobado en Chromium; conservar custom palette sin aplicarla aún; completar colores seguros/edición como extensión AC-30, y verificar instalación/actualización real/teclado físico B6 | PROGRESS: CI final 52345233192, 55 capturas revisadas; no se declara aceptación física ni se pierde configuración importada |

Q09: arquitectura decidida y fundación comprobada en CI. Revisar alcance de
extensión de temas con Alberto antes del corte. No confundir navegador con
aceptación física.

## Decisiones B4 (implementación)

- D38: separar explícitamente identidad física, entorno y acceso; las altas
  contextuales son borradores atómicos. Confirmación de identidad indispensable
  al fusionar; transferencia entre recursos reales solo futura y compatible.
- D39: preview de impacto ligado a revisión y espacio, detalle de cada referencia
  y avisos; eliminar no destruye historia y bloquea ejecuciones en uso.
- D40: corrección rectifica ejes modificados y conserva nombres históricos
  independientes; un cambio real necesita confirmación de continuidad.
- D41: el alcance de edición de extensiones y aceptación pendiente se registra
  en [B4_CORE.md](B4_CORE.md); mantener datos y no aplicar filtros/temas sin
  soporte explícito. No declarar compatibilidad legacy ni aceptación física.

- D42 (B4.05): vocabulario con defaults por perfil y overrides de presentación;
  no modifica nombres de hechos, IDs, ámbitos ni estados canónicos. Plantillas
  desde formulario propio sin clonar uso real. Términos referentes al motor de
  planificación se editan cuando exista B5.
- D43 (D37/F56): tema personalizado por espacio con resolución de paleta guardada
  y overrides; contraste mínimo 4.5:1 para texto/señales y 3:1 acción principal,
  derivación de color de texto/borde de control. Fallback seguro conserva una
  paleta importada incompatible. CRUD avanzado y comprobación física B6.

- D44 (cierre B4): gate final 52390078186 y 85/85 tests verificados, 13 capturas
  B4 revisadas. B4.01–06 cerrados únicamente a alcance técnico. La lista,
  preferencias/rotación, objetivos por periodo, agenda y terminología de plan
  quedan en B5, incluido pulido de feedback para vocabulario custom.
  Exportación parcial, revisión de CRUD avanzado de plantillas/temas,
  conversión puntual, actualización y aceptación física se mantienen en B6.
  No se publica a main, no se retoma compatibilidad automática ni se infieren
  identidades de recursos reales.

- D45 (Q10): ranking puro, filtros de intención/eligibilidad y contexto fijo;
  deuda derivada del último hecho fechado por identidad física, seis pesos
  editables, preferencia automática blanda, diversidad entre equipos y
  desempate estable. Valores y normalización en [B5_PLANNING.md](B5_PLANNING.md).
- D46: orden manual independiente de prioridades y asignación, pin protege
  puesto absoluto, revisión paginada con selección de todo filtro, preview
  excluye incompatibles en lote; cierre pregunta disposición explícita.
- D47: agenda opcional, conflictos par fecha/franja; reemplazo confirmado
  quita agenda completa del plan afectado sin cerrar recorridos; pausada
  dormida, reanudación revalida. Metas contabilizan hechos fechados reales.
- D48: personalización de feedback neutral y vocabulario de planificación;
  privacidad de sugerencias y métricas no revela actividades ocultas.
  Gate final B5.06 [52405938333](https://github.com/Badfriend20/backlog_quest/actions/runs/52405938333) aprobado; alcance de accesorios, datos reales y corte B6.

- D49 (cierre B5): primer y último gates reales aprobados, [52405938333](https://github.com/Badfriend20/backlog_quest/actions/runs/52405938333) sobre
  `dc2c420d177d3310116327f5ef48a64ea0e18355`, 106/106 tests, revisión visual de 12 capturas B5 finales.
  Cierre técnico no implica aprobación de conversión ni física.
  B6.01 revisa extensiones y límites sin asumir identidades reales.

## B6 · decisiones de conversión

- Agrupaciones físicas y hosts de software confirmados explícitamente por el usuario,
  sin versión de sus identidades en el repositorio. No se retiran equipos por inferencia.
- Q11 resuelta para el respaldo vigente: discrepancia de prioridad y reglas de
  software/entorno confirmadas por el usuario. Plan privado confirmado y persistido
  dentro de la auditoría; no publicar ese mapeo en Git. Se prueba compatibilidad
  futura sin alterar hechos históricos.
- Q07: confirmación explícita de Alberto (28-12-2026) de aplazar solo simulador,
  temporizador, gráficas/CSV/ICS, gestión avanzada de temas y portabilidad parcial.
  Preservar datos, presets, pesos, agenda y respaldos completos. Las partes básicas
  y demás funcionalidades de corte siguen en alcance; el cierre técnico exige la
  implementación y evidencia de [B6_RECONCILIATION.md](B6_RECONCILIATION.md). Q12 queda abierta para prueba/corte. Véase B6_CONVERSION y PROGRESS.
- F41/F45/F50: los movimientos son absolutos y respetan pines. Aplazar cambia
  expectativa y posición configurada de futuro, pero no ejecución, créditos ni historia.
  F53/F63: vaciado del activo conserva catálogos y ajustes; eliminación solo de
  archivados no activos, con respaldo y confirmación explícita.

- Cierre técnico B6.01 (29-12-2026): matriz individual F01–F68, evidencia local y
  límites de implementación en B6_RECONCILIATION. Decisiones técnicas, no nuevos
  diferimientos: navegación volátil por espacio; portada raster local hasta 1 MiB;
  hechos históricos por ID de recurso cuando conocido; copia selectiva con IDs nuevos;
  corrección explícita de ámbito, recuperación de revisión anterior completa.
  Q12 sigue abierta; no hay aprobación física ni corte.

- B6.04 (decisión técnica): distinguir cierre estático del shell y totalidad
  de precache; mantener 450/150/500 KiB y fijar 600 KiB provisional offline
  completo. Lazy sin eliminar offline. Aplicación de update solo con una
  ventana del scope, sin operación/borrador activo y confirmación explícita.
  No implica diferimiento ni cambio de contrato. [B6_GATE.md](B6_GATE.md).
  Q12 sigue abierta; recomendar preview HTTPS aislado, sin cargar datos
  privados por terceros. No declarar aceptación física o aprobación de corte.

- B6.05 preparación (no corte): metadata de versión generada por build para
  UI, manifest y endpoint de red sin precache; allowlist del artefacto, conservar
  4.0.6 y v6 en almacenes separados. Ensayo local con SW bloqueados confirma
  persistencia, no instalación ni actualización legacy. Q12 todavía sin
  aprobación; recomendación de origen HTTPS distinto y rollback por nuevo
  commit, no force ni borrado de storage. Ver [B6_RELEASE.md](B6_RELEASE.md).

- Q12 (29-12-2026, confirmación explícita de Alberto): no dispone de prueba física previa; autoriza integrar a main cuando no haya pendientes técnicos bloqueantes. Se realiza corte directo con CI del candidato, verificación HTTP y navegador sintético en el sitio publicado. Preservar último respaldo privado disponible, ambos almacenes y rama rollback/4.0.6-pre-v5. No se afirma respaldo posterior al último recibido ni aceptación física; si ha cambiado, reconvertir cuando se facilite. No se añaden diferimientos Q07.

- B6.06 (ejecución Q12): main en 5.0.0 tras CI candidato verde, publicación HTTP y prueba Chromium de producción aprobadas. Cambia autoridad de mantenimiento a main; rama transformación histórica. Q07 permanece aplazado; aceptación física/instalación legacy no comprobada y no requerida como entrada por decisión explícita. Registro en B6_RELEASE y PROGRESS, rollback anterior preservado.
