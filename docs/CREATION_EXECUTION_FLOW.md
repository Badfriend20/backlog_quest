# Bloque 3: ejecutar, planificar y registrar

> Documento histórico del bloque correspondiente. La frontera persistente y las decisiones de corte vigentes están en [CREATION_FINAL_SCHEMA](CREATION_FINAL_SCHEMA.md) y [CREATION_PROGRESS](CREATION_PROGRESS.md).

## Refinamiento 4.0.1

Editar una partida permite corregir su dispositivo o copia sin crear un recorrido
nuevo. Los recursos ya vinculados se distinguen de los demás disponibles. Cuando se
selecciona uno no vinculado, el formulario permite usar una copia del mismo título
que ya lo admite o vincularlo expresamente a la copia actual si el canal es compatible.
La vinculación y la partida se guardan en una sola transacción; cancelar descarta ambas.
El modo **Corregir el dato registrado** no inventa una transferencia histórica. El
modo **Registrar un cambio real** conserva el contexto anterior y verifica continuidad
cuando cambia la copia. Los bloqueos se enumeran junto al botón Guardar.

## Flujo

Desde el detalle, la biblioteca o la lista, **Gestionar partidas** (o el término del
perfil del espacio) abre un único editor de ejecución:

- **Iniciar nuevo:** crea otra identidad aunque ya haya partidas pausadas o activas.
- **Continuar uno existente:** el usuario elige el recorrido; no se busca uno "parecido"
  ni se cambia silenciosamente su contenido. Cambiar un acceso conocido exige confirmar
  que se conserva el progreso.
- **Planificar para después:** reserva la intención sin inventar fecha de inicio; la
  agenda es opcional, los bloques de calendario se derivan de esa misma identidad.
- **Registrar uno pasado:** resultado, fechas y contexto opcional. Desconocer una fecha
  no impide registrar el hecho. No crea una misión ni reserva franjas.

La actividad completa es un ámbito válido, sin contenido principal ficticio. Acceso y
recurso son opcionales e independientes. Si se elige un acceso, los recursos disponibles
respetan su compatibilidad. Cerrar un contenido no cuenta como terminación de la
actividad completa salvo elección explícita. Cerrar una partida no cierra las otras.
Las relaciones se retiran y restauran desde el detalle, con identidad y snapshots
intactos; un acceso o contenido en una ejecución activa/planificada no se retira hasta
resolver esa relación.

## Frontera de ejecución

`shared/kernel/journeyModel.ts` contiene los tipos compartidos; las reglas de
`backlog/domain/model` son la autoridad de las transiciones. `executionCommands.ts`
integra los comandos; `executionProjection.ts` genera las filas que todavía leen las
pantallas. `relationLifecycle.ts` maneja el retiro y la restauración.

`executionDocument.ts` guarda un documento de trabajo con `schemaVersion: 3` cuando
hay recorridos gestionados por el nuevo modelo. Por cada uno persiste una entrada
`executions[]` con la actividad, el recorrido canónico y, si existía una misión,
su identificador de navegación. Elimina del documento sus filas proyectadas de
`playthroughs`, `missions`, reglas y excepciones de agenda. En la lectura las
reconstruye; **no hay una segunda partida gestionada persistida como misión**.
Las excepciones del calendario se incorporan a la agenda canónica al editarlas.

No es un compromiso de compatibilidad con JSON anteriores. Es una frontera temporal
para probar el cambio sin convertir el respaldo real. Se retienen los registros
antiguos aún no convertidos como hechos de origen, no para soportar dos contratos
en producción. Los agregados antiguos de actividad y lista siguen presentándose
en el documento de transición. El corte único eliminará ese formato mixto y la
entrada v2; conservará solamente los hechos de interés (identidad, fechas conocidas,
progreso, notas, resultados y snapshots), no sus estructuras ni APIs.

## Verificación

- `executionCommands.test.ts`: inicio mínimo, nueva vs. continuación, cierre aislado,
  planificación/agenda, registro pasado sin fecha, continuidad y retiro/restauración.
- `CreationFlow.test.tsx`: interacciones del editor desde el detalle, crear y registrar,
  planificar y continuar por identidad.
- `browserBacklogStorage.test.ts`: documento v3, ausencia del espejo y recarga real
  mediante el almacenamiento local simulado.
- `scripts/smoke-creation.mjs`: añade recorrido mínimo, captura escritorio/móvil y
  recarga del documento; pendiente de ejecución física en Chromium/CI.

## Pendientes de corte

El documento completo todavía necesita la envoltura canónica por espacio, modelar
los agregados reales sin duplicación, conversión puntual de los registros anteriores
con el preflight e informe de discrepancias, retiro de los antiguos escritores/editores
y validación de importación/exportación de espacios completos. No se debe fusionar a
main hasta ese corte y las pruebas físicas de pantalla. El usuario no requiere mantener
contratos antiguos; **preservar sus datos reales no implica preservar su representación**.

**Actualización del bloque 4:** v3 fue sustituido como formato de escritura por el documento v4 de espacio; la ejecución sigue teniendo una sola representación persistente. Véase [CREATION_WORKSPACE_FLOW](CREATION_WORKSPACE_FLOW.md). Para los pendientes vigentes de corte, consultar el seguimiento.
