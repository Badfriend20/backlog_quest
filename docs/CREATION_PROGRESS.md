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
| 4. Espacios                             | En curso             | Inicio limpio, catálogos selectivos, duplicación intencional, vocabulario                                     |
| 5. Verificación y corte                 | Pendiente            | Conversión puntual, regresión completa, pruebas móvil/escritorio, import/export, main y Pages                 |

## Punto de retoma — 25-12-2026

- Último incremento funcional: bloque 3, commit `36a87d32a4249ad5b754cde603a77191287e6c35`.
  Checkpoint anterior: `9987a4ea`; bloque 2: `1743db51`.
  Validación: `npm run validate` completa, 266 pruebas en 58 archivos, formato, lint, codificación,
  arquitectura, TypeScript, Vite/PWA y configuración de Pages correctos. Chromium físico pendiente.
- Bloque actual: 4 (espacios). Base de trabajo `b69bc8d41c23f8eeb15fa306fac6d3c8128ea4d5`. Leer «Cómo retomar el bloque 4».
  Criterios: inicio vacío independiente, perfil explícito, selección opt-in de catálogos y configuración,
  duplicado con alcance visible e identidades independientes, guardado/recarga/importación por espacio,
  recuperación y protección del origen. No copiar datos personales por defecto ni desplegar a main.
  El flujo de ejecución es funcional en la rama; el formato global del espacio y la conversión única
  aún no están terminados. No declarar el corte de producción aprobado.
- Checkpoint: actualizar este documento **antes de empezar cada bloque**, después de cada incremento
  verificable y al cerrar. Registrar commit/base, archivos clave, pruebas ejecutadas/fallidas, decisiones,
  límites, siguiente trabajo y pasos exactos de retoma. Si se interrumpe el chat, usar la rama remota como
  fuente de verdad; no repetir bloques completados ni fusionar a main sin completar el corte.
- Regla explícita de Alberto, ratificada durante el bloque 3: **no hay requisito de backward compatibility**.
  Se pueden cambiar o eliminar las estructuras, contratos, nombres, APIs, IDs técnicos y formatos anteriores
  cuando haya un modelo mejor. Preservar los hechos reales (partidas, progreso, fechas conocidas, notas,
  resultados y relaciones con significado) es distinto de preservar sus viejos contratos. Convertir una vez;
  no mantener lectores/escritores v2 como servicio de compatibilidad permanente. No guardar dos fuentes.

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

## Cómo retomar el bloque 4

1. Abrir `refactor/creation-domain`; leer CONTEXT, ADR 0004, [modelo objetivo](CREATION_DOMAIN_MODEL.md),
   [guía de creación](CREATION_FLOW.md), [ejecuciones](CREATION_EXECUTION_FLOW.md) y [roadmap](CREATION_UX_ROADMAP.md).
   Usar este checkpoint y el commit anotado; no repetir los bloques 1–3.
2. Diseñar un único documento de espacio canónico: espacio vacío por defecto, vocabulario, catálogos propios,
   transferencia selectiva de catálogos, duplicar solo lo que se elija y regenerar identidades en la copia.
   No clonar ejecuciones, historial o datos privados accidentalmente. Probar aislamiento y flujo de alta.
3. Completar la frontera de persistencia con el documento por espacio y elegir el nombre/versionado definitivo
   sin cuidar contratos v2. Sustituir los puentes y agregados transitorios en vez de extenderlos. El bloque 5
   hará una conversión puntual de hechos reales con informe y comprobación de integridad.
4. Validar matriz de aceptación con ejemplos, móvil/escritorio, importación/exportación de espacios y
   recuperación de almacenamiento. Actualizar este archivo antes y después del trabajo y cerrar el lote
   solamente tras verificar los criterios. No desplegar ni fusionar a main hasta el corte global.

**Decisiones del bloque 2 aún por revisar si aplica:** en bloque 2 se decidió que canal o forma de acceso identifican una copia sin requerir
ambos; las opciones nuevas se guardan solamente junto con la actividad/relación, y una plantilla nueva
requiere guardar el registro primero. Se conserva el comportamiento histórico al consultar, no se elimina
una relación referenciada mientras no exista retiro canónico conectado a UI. Validar estos comportamientos
si algún escenario práctico de Alberto requiere refinamiento.
