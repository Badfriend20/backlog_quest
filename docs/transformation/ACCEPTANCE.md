# Matriz de aceptación 5.0 · definición B0

Todos los casos AC están **pendientes de implementación/prueba** de vNext. Esta definición
no es evidencia de aprobación. Especifican resultados observables (sin JSON manual, sin
conocer IDs, sin ayuda del agente), no pantallas ni nombres de campos históricos.
Refinar los detalles sin reducir el resultado en B1–B2; si un caso se cambia, registrar D y
actualizar inventario/roadmap. Mantener resultados por plataforma, build, fecha y evidencia
en PROGRESS o anexos enlazados.

Perfiles de prueba: espacio vacío genérico, videojuegos, lectura, aprendizaje,
proyectos y personalizado; ejemplo sintético por perfil y una colección sintética grande
(1.000 actividades con relaciones y filtros); copia del respaldo privado únicamente fuera
del git. Pruebas de dominio para invariantes, de integración para transacciones/lectura,
de navegador móvil/escritorio para flujos y estados; verificación física aparte.

| ID    | Escenario y acción de la persona                                                                                                         | Resultado comprobable                                                                                                                                                                                                                                                     | Bloque |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AC-01 | Pantalla de bienvenida, espacio vacío: alta por nombre de actividad, sin catálogo ni agenda                                              | Alta válida, accesible después de recargar; no crea hijos, historial, dispositivos ni vinculaciones ficticias                                                                                                                                                             | B3–4   |
| AC-02 | Nuevo espacio de lectura desde gaming; alta libro físico y lectura, luego curso y proyecto en sus propios espacios                       | Flujo válido sin vocabulario gaming ni campos obligatorios de recurso/plataforma; estado anterior intacto                                                                                                                                                                 | B3–4   |
| AC-03 | Perfil personalizado, elegir capacidades y términos; ocultar capacidad no utilizada                                                      | Reetiqueta sin cambiar IDs o hechos; no borra registros existentes sin aviso; navegación y ayudas coherentes                                                                                                                                                              | B1–4   |
| AC-04 | Actividad sin catálogos. Crear acceso/plataforma/recurso/entorno desde su selector y guardar                                             | Se selecciona el registro nuevo y todas las relaciones se guardan juntas; cancelar no deja registros accidentales; motivo/solución visible si incompatible                                                                                                                | B4     |
| AC-05 | Dos accesos de una actividad, varios recursos por entorno, campaña y DLC; cambiar notas, portada o prioridad                             | Una actividad con relaciones explícitas, no copias duplicadas por dispositivo; editar un campo no toca contextos ni ejecuciones                                                                                                                                           | B4     |
| AC-06 | Iniciar ejecución del todo o de una parte, con o sin agenda; planificar sin empezar                                                      | Solo la ejecución existe como autoridad; misión/plan vistos sin duplicación; no se registra uso/terminación antes de hacerlo                                                                                                                                              | B4–5   |
| AC-07 | Pausar y continuar la misma partida, empezar aparte un DLC u otra licencia con progreso independiente                                    | Preserva ID y avance de la primera solo si corresponde; crea nueva ejecución por decisión explícita; no inferir cross-save                                                                                                                                                | B4     |
| AC-08 | Corregir OS errado de una ejecución; después cambiar realmente a otro contexto; registrar ejecución pasada sin fecha                     | Corrección no inventa cambio/uso; cambio real conserva contexto anterior; pasado no inventa fecha ni misión activa ni agenda                                                                                                                                              | B4     |
| AC-09 | Terminar campaña o parte, completar actividad, abandonar, registrar terminación histórica                                                | Métricas de actividad y parte según ámbito y resultado; repeticiones derivadas; abandono no cuenta como terminación; tiempo ausente no es cero ni horas inventadas                                                                                                        | B4     |
| AC-10 | Registrar un recurso físico con Windows/Bazzite, otro con los dos, plataforma en ambos y acceso de Steam; modificar regla global         | Compatibilidad futura se calcula desde una sola regla, no 85 ediciones; solo dos recursos físicos, acceso único; consolas/libro sin entorno válidos                                                                                                                       | B4     |
| AC-11 | Excepción de un juego incompatible en Bazzite, acceso desconocido, equipo retirado; asignar dispositivo                                  | Ver por qué se admite o no, distinguir desconocido/no aplica/ninguno; elegir otro contexto, corregir excepción explícitamente o guardar intención pendiente                                                                                                               | B4–5   |
| AC-12 | Dos registros del mismo equipo físico, decenas de accesos y recorridos, listas, catálogos y preferencias                                 | Preview por clase sin doble contar misión-derivada; fusionar una vez, deduplicar vínculos, preservar OS y hechos, resolver conflictos y permitir recuperar/deshacer                                                                                                       | B4     |
| AC-13 | Vender equipo A y mover intención futura al equipo B (distinto)                                                                          | Se retira/excluye A del futuro, se reasignan solo las relaciones elegidas a B; historia sigue diciendo A y entorno real; no se afirma que se jugó en B                                                                                                                    | B4–5   |
| AC-14 | Un catálogo utilizado en partida cerrada, una abierta o preferencia fija. Retirar, eliminar o reasignar                                  | Explica dependencias reales, ofrece resolución en el mismo flujo; no deja vínculo vivo inválido ni prohíbe retirar por mero historial; confirma impacto                                                                                                                   | B4     |
| AC-15 | Renombrar/fusionar plataformas, accesos, tipos, recursos o entornos con el mismo nombre                                                  | No se fusiona accidentalmente; operación explícita, IDs y snapshots correctos, reglas/plantillas/filtros coherentes                                                                                                                                                       | B4     |
| AC-16 | Guardar draft con relación inválida, cancelar alta anidada o simular fallo de escritura/cuota; corregir y guardar; deshacer              | Motivo visible y acción, borrador no desaparece; ningún cambio parcial ni éxito falso; estado previo recuperable; guardar válido funciona                                                                                                                                 | B3–4   |
| AC-17 | Lista manual: modificar prioridad, mover exactamente, fijar/liberar, asignar preferencia y revisar ranking                               | Prioridad es la misma en Biblioteca/Inicio/Plan; asignación y pin independientes, posición manual solo cambia por intención; pin protege de movimientos                                                                                                                   | B5     |
| AC-18 | Revisar toda la Lista por nombre/prioridad/recurso, detectar no asignados, seleccionar filtrados y editar masivamente                    | Alcance completo indicado (no solo página), incompatibles/posiciones fijas excluidos o explicados; cambios atómicos; no tocar historial ni orden por revisar                                                                                                              | B5     |
| AC-19 | Dos entornos de un equipo, otro poco usado, prioridad baja/alta, dependencias/fecha futura y asignación fija                             | Elegibilidad verificable y explicación de factores; uso físico agrupado, baja reduce influencia sin retirar, deuda de rotación y diversidad solo con alternativas; determinismo, ranking no muta                                                                          | B5     |
| AC-20 | Grid/lista, tarjetas de varios estados y textos largos a 360/384/412 px, tablet/desktop, diferentes temas                                | Alineaciones/espaciado y jerarquía coherentes, prioridad y estado distinguibles, target de acciones frecuentes ≥44 px; no truncamiento crítico, overflow ni acciones duplicadas                                                                                           | B2–6   |
| AC-21 | Teclado, foco, Escape/Back/gesto, scroll y modales anidados, selección táctil, escala de texto                                           | Flujo navegable y accesible, foco vuelve, perder borrador exige decisión cuando procede; lector de pantalla y sin depender de color/hover                                                                                                                                 | B2–6   |
| AC-22 | Desde Inicio, Lista, Biblioteca, Plan y Más: buscar, editar, crear y acceder a ajustes/catálogos                                         | Una ruta natural por intención y controles uniformes; acciones avanzadas contextuales; sin pantallas o explicaciones redundantes y ajuste tiene efecto real                                                                                                               | B2–6   |
| AC-23 | Crear, reutilizar catálogos elegidos, duplicar, importar/exportar y archivar espacios; cargar ejemplo                                    | Aislamiento, IDs consistentes, preview de alcance; práctica en espacio aparte, original intacto; protección del activo/principal y recuperación                                                                                                                           | B3–4   |
| AC-24 | Exportar/importar JSON de versión vigente, corrupción, falta espacio, recarga y reinicio offline                                         | Round-trip semánticamente exacto, escritura atómica, respaldo válido nunca pisado, actualización PWA segura, ningún dato privado incluido involuntariamente                                                                                                               | B3/6   |
| AC-25 | Marcar privadas, ocultar, buscar, ver sugerencias/Plan/historial y exportar subconjunto                                                  | Privacidad consistente con preferencia explícita en vistas y exportaciones; full backup advierte información sensible; otro espacio no filtra datos                                                                                                                       | B3–6   |
| AC-26 | Revisar arquitectura e invariantes; ejecutar comandos y proyecciones repetidas                                                           | Una fuente canónica; no QuestData/proyecciones espejo mutables ni lector de formatos anteriores; proyecciones y ranking deterministas sin side effects                                                                                                                    | B1/3–6 |
| AC-27 | Convertir una copia del último respaldo de Alberto                                                                                       | Conciliar títulos, accesos, relaciones, contenidos, ejecuciones, estados, resultados, fechas, notas, portadas, progreso, agenda, privacidad, intención y preferencias; informe de correspondencias/ambigüedades; original intacto; importar/exportar/recargar sin pérdida | B6     |
| AC-28 | Desplegar corte 5.0 y usarlo en teléfono, cambiar espacios, relaciones y comprobar actualización                                         | CI/unit/integration/navegador aprobados, versión y assets servidos verificados, rollback disponible, aceptación física registrada aparte; ninguna versión parcial sustituye main sin puerta de salida                                                                     | B6     |
| AC-29 | Misión con franjas el mismo día en distintas horas/franjas; dos coinciden, aplazar, añadir/omitir excepciones, entrar a Plan sin horario | Conflicto por regla explícita y decisión de reemplazo; no mueve agenda al navegar; plan sin agenda visible; duraciones estimadas distintas de tiempo real; ICS si se conserva                                                                                             | B5     |
| AC-30 | Crear filtro guardado, plantilla, objetivo de periodo, sesión real o tema editable (si entran al corte)                                  | Datos y exportación coherentes, reutilización sin clonar historia; métrica solo de hechos, preferencia no altera reglas; cada extensión resuelta en inventario/D15                                                                                                        | B4–6   |

## Reglas de evidencia y umbrales

- Para AC de dominio: pruebas positivas/negativas, idempotencia donde aplique, referencias
  inválidas, datos vacíos, operaciones en lote y datos retirados; resultado esperado y
  comando ejecutado. Para AC de UI: reproducir desde estado vacío, interacción real,
  recarga y al menos un caso de error y cancelación.
- Verificar ventanas móviles de 360/384/412, tablet y escritorio, uso de teclado,
  accesibilidad automatizada (axe WCAG relevantes), contraste de temas, targets,
  reflow al aumentar tamaño de texto; capturas de prototipos / app y revisión visual.
  Axe no sustituye revisión visual ni física.
- Dataset grande: medir tiempos entrada/filtrado/ranking/guardado con 1.000 actividades
  sintéticas en un entorno comparable, documentar percentiles o repeticiones; decidir
  presupuesto razonado en B3, no inventar aprobación por valor aislado.
- En B6, probar en navegador real Chromium y comprobar versión y assets de Pages solo
  cuando se deba publicar. Alberto hará la aceptación física en móvil; si previo a main
  no hay preview disponible, explicar limitación y definir corte/rollback con él.
- Marcar cada AC como pendiente, parcial, aprobado (con evidencia), bloqueado o diferido
  explícitamente con decisión y plan de conservación de datos. El cierre técnico no
  equivale a aceptación física. No eliminar AC para obtener verde.

## B1 · Evidencia de contrato (no aceptación de aplicación)

Todos los AC de implementación y pruebas físicas siguen pendientes de su bloque.
La evidencia de B1 es una especificación comprobable, no una pantalla funcional.

| Grupo               | Evidencia de B1                                                                   | Falta                                               |
| ------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------- |
| AC-01–05, 16, 23–26 | Esquema, espacio mínimo, aislamiento, perfiles, identidad y portabilidad          | Flujos, store, persistencia real y errores UI B2–B4 |
| AC-06–15, 27        | Compatibilidad, scopes, snapshots, comandos, historial y operaciones de identidad | Comandos reales y flujos B2/B4; conversión B6       |
| AC-17–19, 29        | Intención, prioridades separadas, pin, asignación y agenda                        | Ranking, rotación y planificación B5                |
| AC-20–22, 28, 30    | Requisitos preservados; contrato no demuestra visual, offline ni rendimiento      | Pruebas de B2–B6                                    |

Ejecutar `python docs/transformation/contract/verify_contract.py` (Python 3 +
jsonschema): forma, referencias/integridad I01–I20 de COMMANDS, 11 ejemplos,
31 contraejemplos rechazados, 15 casos de compatibilidad y 6 comprobaciones de
identidad/transferencia/crédito. El verificador es oráculo documental y **no**
sustituye pruebas de todos los comandos ni implementación del nuevo importador.

## B2 · Evidencia de diseño, no aceptación de runtime

| Casos            | Evidencia                                                                                       | Pendiente                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| AC-01–05, 16, 23 | UX-01–03: alta mínima, espacios, borrador y validación, demo contextual                         | Persistencia/importación y fallos reales B3/B4                      |
| AC-06–11, 29     | UX-04/05: plan sin contexto, comenzar, incompatibilidad, excepción, cambio/continuidad y cierre | Compatibilidad completa, agenda, crédito, datos reales B4/B5        |
| AC-12–15         | UX-07: fusión, retiro, reasignación y preview 85 sintéticas                                     | Transacciones y todas las referencias/clases B4                     |
| AC-17–19         | UX-06: revisión y selección de 85, prioridad/pin/contexto separados                             | Ranking/rotación y lote real B5                                     |
| AC-20–22         | Auditoría fuente, sistema visual, cinco tamaños especificados, 32 contrastes, 11 recorridos DOM | Gate real de navegador y capturas B3.03/B3.06; aceptación física B6 |
| AC-24–28, 30     | Flujos/alcance y estados especificados; no implementados en demo                                | B3–B6                                                               |

Ver [VERIFICATION.md](prototype/VERIFICATION.md). No se aprueban AC de la app por
prototipo. Chromium no disponible en este entorno; el script real queda preparado
y se ejecutará en B3.03/B3.06. El usuario puede revisar/ajustar dirección; no se
declaró su aceptación ni se publicó a main.

## B3 · Evidencia técnica de runtime

CI final [52345233192](https://github.com/Badfriend20/backlog_quest/actions/runs/52345233192)
sobre 64d3956. 55 pruebas TS; Chromium B2+B3 a 360/384/412/768/1280,
axe grid y claro, texto 200%, Back/Escape/foco y 55 capturas revisadas.
Prueba de IDB, persistencia, CAS, cuota simulada, import/export, recuperación
y offline aprobadas. Medición 1.000 actividades: entrada 355 ms, filtro
463/463/447 ms, guardado 931 ms, reload 356 ms (runner sintético).
No es aceptación de los flujos de B4/B5 ni del teléfono de Alberto.

| Casos                  | Estado                     | Evidencia y falta                                                                                                                                                                              |
| ---------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01, 02–03, 16, 23   | Parcial                    | Alta mínima/recarga, perfiles y comandos, JSON v6 y espacios; queda flujo relacional/vocabulario y validación de datos finales                                                                 |
| AC-20–22               | Parcial (gate B3 aprobado) | Tokens, primitives, cinco tamaños, axe en grid/claro, capturas revisadas, Back/Escape/foco. Teclado virtual/temas completos/aceptación física B6; futuras pantallas verificarse en sus bloques |
| AC-24–26               | Parcial (gate B3 aprobado) | IDB/CAS/recuperación y offline reales, benchmark 1.000, arquitectura y privacidad inicial; actualización entre versiones y privacidad completa en B4–6                                         |
| AC-04–15, 17–19, 27–30 | Pendiente                  | Alcance B4–B6 según matriz. Custom theme preservado, fallback Midnight hasta resolver extensión AC-30; no se promueve main                                                                     |

Los AC que cruzan varios bloques no se declaran aprobados para todo 5.0.

## Evidencia inicial B4 (28-12-2026)

Ver [B4_CORE.md](B4_CORE.md). Las pruebas de comandos cubren escenarios de
AC-04, 05, 07–15 parcialmente con fixtures sintéticos; B4 gate inicial de navegador
aprobado (CI 52385916158; 384/1280, diez capturas revisadas). Sin nueva
aprobación física. Refinamiento posterior requiere nuevo CI.
B4.06 no se cierra hasta la verificación correspondiente. AC-17–19, 29, agenda
y rotación siguen en B5; corte/portabilidad real y aceptación física B6.

## Refinamiento B4.05–06

Segundo gate sobre bfa974b (52386748702) aprobado. Se añaden 12 casos locales
(85/85 totales), vocabulario/temas, extensiones y guardas de no invención.
El gate final incluye creación desde espacios vacíos de seis perfiles, edición
de vocabulario, contraste/tema, plantilla, campos, sesión, checklist, privacidad,
vista guardada y exportación. Primer run 52388171347: 85/85, B2/B3 correctos, B4 se detuvo al verificar
casilla asíncrona en aprendizaje. Lectura y alta de sesión real alcanzadas;
corregida espera del commit y control busy. Run 52389147008 verificó los
seis perfiles, lectura, módulo, sesión y checklist. Se detuvo en etiqueta
Colección (Biblioteca); corregida etiqueta, reintento aprobado.
AC-17–19/29, objetivos de periodo y agenda B5, exportación parcial y prueba física
B6; no confundir con aprobación integral de AC-22/25/30.

## Cierre técnico B4 · evidencia final

CI [52390078186](https://github.com/Badfriend20/backlog_quest/actions/runs/52390078186)
sobre 2677885, aprobado íntegro, con 85/85 pruebas, gate real B2/B3/B4 y
13 capturas B4 revisadas (artefacto 18090845428). Los intentos anteriores quedan
como registro de defectos corregidos, no como gate vigente.

| Criterios    | Evidencia B4                                                                                                                                            | Pendiente fuera del alcance                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| AC-01–05, 16 | Alta mínima y contextual, seis perfiles, relaciones opcionales, validación y drafts; overrides sin cambio del dominio                                   | Aceptación física B6                                                              |
| AC-06–09     | Ejecuciones y estados, contexto, corrección/transición, historia, scope/crédito                                                                         | Agenda/planificación no iniciada B5; datos reales B6                              |
| AC-10–15     | Compatibilidad por contexto, excepciones y operaciones transaccionales, preview y fusión de 85 referencias futuras sintéticas + estructural e histórica | Preferencias/ranking de lista B5; identidades reales B6                           |
| AC-20–22     | Evidencia visual responsive de B2/B3/B4, tema custom y contraste validado                                                                               | Lista/Plan/Inicio B5; teclado/táctil físico B6 y pulido de textos de confirmación |
| AC-23–26     | Seis espacios aislados, privacidad local, export y persistencia real, controles arquitectónicos                                                         | Privacidad transversal B5, exportación parcial, actualización y prueba física B6  |
| AC-30        | Plantilla, campos tipados, sesión/checklist, tema editable, filtro guardado y export                                                                    | Objetivos de periodo B5; alcance CRUD avanzado B6                                 |
| AC-17–19, 29 | No se cierran en B4                                                                                                                                     | B5                                                                                |
| AC-27–28     | No se cierran en B4                                                                                                                                     | B6                                                                                |

No se declara conformidad WCAG integral ni aceptación física por el gate.

## B5 · cierre técnico

Consultar [B5_PLANNING.md](B5_PLANNING.md). 106/106 pruebas locales y build/PWA.
AC-17/18: orden, pin, mover lote, selección/preview 85 sintéticos, prioridad
y asignación independientes cubiertos en dominio; AC-19: deuda por recurso,
preferencia fija, prioridad baja, fechas/dependencias/privacidad, diversidad
y ranking puro; AC-29: agenda, excepción, conflicto, reemplazo y pausa;
AC-30: metas reales, plantilla de agenda, configuración; AC-20–22 y 25
requieren gate visual/privacidad transversal. El nuevo script valida recorridos
384/1280 y exportación. Primer gate real 52404418314 aprobado; 12 capturas revisadas. Segundo CI 52405290645 verificó B5; regresión B4 falló en selector ambiguo (getByLabel Actividad), no por dato. Se prueba por rol textbox y se refina acceso al conflicto; gate final aprobado en CI [52405938333](https://github.com/Badfriend20/backlog_quest/actions/runs/52405938333), artefacto 18096522462.

| Criterios | Evidencia final B5                                                                                                                               | Resto en B6                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| AC-17–18  | Pin, posición exacta, prioridad compartida, 84 de 85 filtradas incluyendo varias páginas, preview 83 compatibles y una intacta                   | Datos reales y uso físico móvil                                       |
| AC-19     | Pruebas de fecha, acceso, dependencia, preferencia fija, recurso retirado/bajo, deuda física y diversidad; sugerencia y contexto en navegador    | Calibración de pesos con datos reales                                 |
| AC-29     | Conflictos por fecha/franja, dos franjas el mismo día, exclusión en pausa, reanudación y excepciones por test, exportación y calendario derivado | Uso físico y verificación de formatos opcionales acordados            |
| AC-30     | Metas por hechos, pesos, perfiles y plantillas agenda, vocabulario y regresión de extensiones anteriores                                         | Alcance de extensiones avanzadas/portabilidad                         |
| AC-20–26  | Gates B2–B5 verdes y revisión visual de capturas a 384/1280 B5; regresión de capacidades, temas, aislamiento, privacidad y export                | Aceptación física, exportación parcial y actualización entre releases |

AC-27–28 se mantienen pendientes: no hubo conversión ni promoción a main.

## B6 · conversión validada técnicamente (no aceptación física)

[B6_CONVERSION.md](B6_CONVERSION.md): conversión offline con plan confirmado,
cinco pruebas sintéticas, lectura exacta del original, importación/exportación y
round-trip por comandos v6, reconciliación por actividad. Salida y auditoría
privadas guardadas; original intacto. Cero excepciones pendientes y asignaciones
fijas compatibles. AC-27 tiene evidencia técnica de datos y recarga: Chromium
local 384×854 importación por UI, persistencia real IndexedDB, reload y exportación
JSON idéntica; datos privados fuera de Git/CI. Revisión de diferencias del producto B6.01 cerrada técnicamente; quedan gate integral,
accesibilidad y aceptación física B6.04.
AC-28 pendiente: no hay publicación ni prueba física entre releases/rollback.

### Checkpoint intermedio B6.01

F04/F41/F45/F48/F50/F53/F58/F63: cambios y límites registrados en
[B6_CONVERSION.md](B6_CONVERSION.md). Pruebas de comandos y navegador sintético
384/1280 aprobadas localmente, no se modifican los estados finales de AC-27/28
ni se sustituye B6.04 por el checkpoint. Solo las extensiones avanzadas
especificadas allí quedan diferidas por confirmación de Alberto.

### Cierre técnico B6.01

[B6_RECONCILIATION.md](B6_RECONCILIATION.md): F01–F68, 118 pruebas del runtime

- 5 conversión, dos regresiones específicas 384/1280 en Chromium. No cambia la
  aceptación física ni AC-27/28 a aprobados finales; el siguiente gate es B6.04.
  La primera carga JS aún excede el presupuesto provisional sin compresión,
  y se verificará el rendimiento junto al resto de AC en B6.04.

## B6.04 · gate integral local
Ver [B6_GATE.md](B6_GATE.md) para los 30 estados por AC, nueva regresión relacional
de 1.000 actividades, cinco anchos/seis temas, mediciones, actualizaciones reales,
privacidad y nuevo round-trip exacto privado. Aceptación física/lector de pantalla
y AC-28 pendientes; AC-25 parcial por diferimiento Q07, no se elimina.
CI [52560556272](https://github.com/Badfriend20/backlog_quest/actions/runs/52560556272) aprobada sobre b766561; no es evidencia de despliegue.

## B6.06 · acuerdo de corte
Q12: Alberto autoriza corte directo sin prueba física previa. El candidato 5.0.0 se verifica técnicamente en CI y, tras publicación, por HTTP y Chromium en producción. AC-28 no se declara aprobado por completo: comprobación de actualización en una instalación legacy real y aceptación física no disponibles; no constituyen un requisito previo al corte por decisión explícita. Rollback preservado en rama específica.

## B6.06 · resultado de publicación
CI candidato [52566021776](https://github.com/Badfriend20/backlog_quest/actions/runs/52566021776) y publicación/verificación [52566752957](https://github.com/Badfriend20/backlog_quest/actions/runs/52566752957) aprobadas. AC-28 parte técnica/publicación: versión 5.0.0 y 29 archivos reales por SHA-256; arranque de Chromium móvil simulado, worker v6 activo, navegación y recarga offline, importación/exportación idéntica sintética; rollback rama y árbol verificados, ensayo storage previo. AC-28 parte física/actualización de instalación legacy real: no comprobadas; Q12 permitió corte directo. AC-27 respaldo real reconvertido anteriormente y verificado exacto de nuevo en este candidato, sin incluir datos privados en publicación. No se declara aceptación física integral.
