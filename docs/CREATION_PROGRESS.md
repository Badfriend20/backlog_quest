# Seguimiento de la refactorización de creación

**Rama:** `refactor/creation-domain`. **Base:** `ea8094e7` en main.
Este trabajo es una excepción a la integración inmediata descrita en CONTEXT: se conserva una
rama independiente hasta que exista un incremento funcional completo y datos protegidos,
no se despliega un dominio a medio conectar. No es un fork permanente.

| Bloque                                  | Estado               | Alcance                                                                                                       |
| --------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1. Modelo y relaciones                  | Núcleo implementado  | Modelo canónico, comandos, proyecciones, invariantes, diagnóstico de transición                               |
| 2. Creación de actividades y relaciones | Implementado en rama | Definir frontera persistente, altas contextualizadas y borrador transaccional; integrar operaciones de modelo |
| 3. Partidas y misiones                  | En curso             | Nueva/continuar/registrar, proyecciones y planificación en UI; retirar duplicación                            |
| 4. Espacios                             | Pendiente            | Inicio limpio, catálogos selectivos, duplicación intencional, vocabulario                                     |
| 5. Verificación y corte                 | Pendiente            | Conversión puntual, regresión completa, pruebas móvil/escritorio, import/export, main y Pages                 |

## Punto de retoma — 25-12-2026

- Último incremento completo: bloque 2, commit `1743db51dbd71d6b3e3dc2c064492da5e72d0418`.
  Validación: 257 pruebas, compilación y arquitectura correctas. Chromium físico pendiente.
- Bloque actual: 3. Leer la sección «Cómo retomar el bloque 3» y los documentos que enlaza.
- Criterios de cierre: iniciar sin acceso, contenido o recurso obligatorio; crear una partida independiente,
  elegir una existente para continuar, registrar una pasada sin misión, cambiar contexto con confirmación,
  planificar de forma opcional, pausar/aplazar/reanudar/cerrar sin modificar otra ejecución; comprobar que
  las proyecciones de misión/historial y agenda comparten la identidad canónica. Mantener componentes
  visuales existentes. No convertir datos personales ni publicar una rama incompleta.
- Checkpoint: actualizar este documento **antes de empezar cada bloque**, después de cada incremento
  verificable y al cerrar. Registrar commit/base, archivos clave, pruebas ejecutadas/fallidas, decisiones,
  límites, siguiente trabajo y pasos exactos de retoma. Si se interrumpe el chat, usar la rama remota como
  fuente de verdad; no repetir bloques completados ni fusionar a main sin completar el corte.
- Regla de evolución: no preservar contratos por compatibilidad; si se conserva una proyección temporal,
  debe estar derivada, aislada y con fecha de eliminación en el plan. No persistir dos fuentes de ejecución.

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

## Cómo retomar el bloque 3

1. Leer CONTEXT, ADR 0004, [modelo objetivo](CREATION_DOMAIN_MODEL.md), [guía de creación](CREATION_FLOW.md)
   y [roadmap](CREATION_UX_ROADMAP.md). Abrir la rama existente, no partir de main.
2. Incorporar los comandos de recorrido del bloque 1 al flujo de inicio, planificación, pausa, continuación,
   cambio de contexto, registro pasado y cierre. Ofrecer selección explícita de ámbito, acceso y recurso opcionales.
3. Hacer que las misiones, historial, lista, calendario y métricas lean proyecciones canónicas; eliminar estado espejo
   y el vínculo ambiguo. Resolver retiro/restauración de accesos y contenido sin pérdida de historia.
4. Implementar la frontera de documento canónico y el mapeo puntual de los hechos existentes con reporte de discrepancias.
   Eliminar el puente de alta y los tipos heredados cuando el resto de consumidores estén listos, sin persistencia dual.
5. Validar AC04–AC09 y AC15 desde interfaz, además de las pruebas de dominio anteriores. Mantener los componentes
   reutilizados y la identidad visual. Registrar cualquier decisión de producto sin resolver y continuar en bloque 4.

**Revisar ahora:** en bloque 2 se decidió que canal o forma de acceso identifican una copia sin requerir
ambos; las opciones nuevas se guardan solamente junto con la actividad/relación, y una plantilla nueva
requiere guardar el registro primero. Se conserva el comportamiento histórico al consultar, no se elimina
una relación referenciada mientras no exista retiro canónico conectado a UI. Validar estos comportamientos
si algún escenario práctico de Alberto requiere refinamiento.
