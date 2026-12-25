# Seguimiento de la refactorización de creación

**Rama:** `refactor/creation-domain`. **Base:** `ea8094e7` en main.
Este trabajo es una excepción a la integración inmediata descrita en CONTEXT: se conserva una
rama independiente hasta que exista un incremento funcional completo y datos protegidos,
no se despliega un dominio a medio conectar. No es un fork permanente.

| Bloque                                  | Estado               | Alcance                                                                                                       |
| --------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1. Modelo y relaciones                  | Núcleo implementado  | Modelo canónico, comandos, proyecciones, invariantes, diagnóstico de transición                               |
| 2. Creación de actividades y relaciones | Implementado en rama | Definir frontera persistente, altas contextualizadas y borrador transaccional; integrar operaciones de modelo |
| 3. Partidas y misiones                  | Flujo implementado   | Nueva/continuar/registrar, proyecciones y planificación; documento de ejecuciones, retiro/restauración        |
| 4. Espacios                             | Flujo implementado   | Inicio limpio, catálogos selectivos, duplicación intencional, vocabulario                                     |
| 5. Verificación y corte                 | En curso             | Conversión puntual, regresión completa, pruebas móvil/escritorio, import/export, main y Pages                 |

## Punto de retoma — 25-12-2026

- Último incremento funcional: bloque 4, commit `e8a768fb40716ad87536cd604dcea2574171860c`.
  Checkpoint de entrada: `56ccaf8605c14c044c15554a66d07298fdf40a30`; bloque 3: `36a87d32a4249ad5b754cde603a77191287e6c35`.
  Validación: `npm run validate` completa, 276 pruebas en 60 archivos, formato, lint, codificación,
  arquitectura, TypeScript, Vite/PWA y configuración de Pages. Pendiente Chromium físico.
- Actual: **bloque 5**, iniciado desde `952ff07a06ba539ffe0a229f08ccf7e4f18a6a72`. Primero se valida el modelo definitivo sin esperar respaldo personal; después se solicita el último JSON para conversión externa. El corte y la publicación quedan al final, tras verificar los datos. Leer «Cómo retomar el bloque 5» y
  [CREATION_WORKSPACE_FLOW](CREATION_WORKSPACE_FLOW.md). La escritura completa normal es el
  documento v4; no hay segundo escritor v2/v3. Las proyecciones internas y el área de conversión
  aún contienen estructuras previas y deben retirarse en el corte único.
- No se alteró el respaldo personal ni main (`ea8094e7d60b2c1dfa36f9123653e2f3e9bb8e08`).
  No declarar el corte de producción aprobado. La rama contiene los cuatro incrementos.
- Checkpoint: actualizar este documento **antes de empezar cada bloque**, después de cada incremento
  verificable y al cerrar. Registrar commit/base, archivos clave, pruebas ejecutadas/fallidas, decisiones,
  límites, siguiente trabajo y pasos exactos de retoma. Si se interrumpe el chat, usar la rama remota como
  fuente de verdad; no repetir bloques completados ni fusionar a main sin completar el corte.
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

## Evidencia de bloque 1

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

## Evidencia de bloque 2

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

## Evidencia de bloque 3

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

## Evidencia de bloque 4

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

## Cómo retomar el bloque 5

1. Abrir `refactor/creation-domain`; leer CONTEXT, ADR 0004, [modelo objetivo](CREATION_DOMAIN_MODEL.md),
   [creación](CREATION_FLOW.md), [ejecuciones](CREATION_EXECUTION_FLOW.md),
   [espacios](CREATION_WORKSPACE_FLOW.md) y [roadmap](CREATION_UX_ROADMAP.md).
   Usar este checkpoint y el commit anotado; no repetir los bloques 1–4.
2. Finalizar primero el modelo y documento nuevos desde cero: retirar `pendingConversion`, lectores
   y campos anteriores que no aporten al modelo; consolidar proyecciones sin duplicación de autoridad.
   No mantener migración automática ni importadores antiguos. Actualizar claves, demos, fixtures,
   exportaciones parciales y paquetes a los contratos definitivos cuando simplifique el producto.
3. Preparar conversión **una sola vez, fuera de la aplicación**. Solicitar a Alberto su último JSON
   cuando el esquema definitivo esté listo. Conservar un original verificable, transformar una copia
   y entregarle un JSON importable en la nueva aplicación. Reportar discrepancias de hechos y
   decisiones sobre fechas, progresos e historiales incompletos. No inventar datos ni mantener esquemas
   por contrato; validar relaciones y resultados por separado. El desarrollo puede avanzar antes
   de tener el JSON; el corte de datos reales requiere ese respaldo y su comprobación.
4. Ejecutar validación completa y aceptación móvil/escritorio, aplicar la matriz del roadmap;
   verificar integridad, reproducibilidad, backup/export/import/recarga y datos privados.
   Solo tras evidencia del corte, integrar a main y verificar Pages. Actualizar este documento antes y después.
   Si se encuentra una decisión sobre hechos personales ambigua, consultarla con Alberto.

**Decisiones del bloque 2 aún por revisar si aplica:** en bloque 2 se decidió que canal o forma de acceso identifican una copia sin requerir
ambos; las opciones nuevas se guardan solamente junto con la actividad/relación, y una plantilla nueva
requiere guardar el registro primero. Se conserva el comportamiento histórico al consultar, no se elimina
una relación referenciada mientras no exista retiro canónico conectado a UI. Validar estos comportamientos
si algún escenario práctico de Alberto requiere refinamiento.
