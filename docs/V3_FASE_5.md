# Fase 5 — Rotación, recursos y planificación

Cierre: 2026-12-08. Rama `v3-renovacion`, código auditado `428e295aa095d7e2823010937d1af0c0a9095b14`. Esquema JSON 2 conservado.

## Contratos y decisiones

- Filtros de lista guardados en preferencias del espacio: búsqueda, estado, prioridad, canal, recurso, etiqueta, dependencias, disponibilidad, rango de fecha y visibilidad de privados/archivados. Las sugerencias aplican el mismo conjunto antes de limitar resultados. El filtro no cambia el orden manual. La fecha de disponibilidad considera la más restrictiva de la actividad y la entrada de lista; un rango de fechas excluye las fechas desconocidas.
- Rotación: seis multiplicadores de 0 a 3, default 1, normalización de valores inválidos y redondeo a centésimas. El desglose corresponde a la puntuación; las penalizaciones se muestran como aportes negativos. La simulación compara ranking actual y alternativo con fecha, filtros y pesos temporales. Solo se guardan los pesos mediante acción explícita; no se altera la lista. No predice finalizaciones futuras.
- Movimiento grupal: conserva orden relativo de la selección, posiciones fijadas y misiones activas. Rechaza nuevas inversiones de dependencias; no corrige automáticamente las inversiones preexistentes. Deshacer restaura el estado previo. El arrastre táctil se realiza entre manejadores visibles, sin desplazamiento automático de pantalla.
- Recursos y canales: tarjetas con estado, conteos, último uso registrado y acceso a colección filtrada, manteniendo compatibilidades y datos históricos.
- Calendario: proyección de reglas activas, vista semanal, mensual y agenda, navegación de fechas y regreso a hoy. Las excepciones de una sola fecha/franja pueden agregar, omitir o mover sesiones sin modificar la regla recurrente. Un movimiento agrupa omisión y adición; restaurarlo revierte ambas y comprueba conflictos. Las excepciones heredadas válidas se conservan. Las duraciones son estimaciones de 10–600 minutos por sesión y se agregan como rango, no como tiempo registrado.
- ICS: eventos de día completo con fecha local, franja y rango de duración en descripción. No se inventan horas ni se crean alarmas a horas concretas. Se excluyen actividades privadas por defecto. El archivo escapa texto y conserva UTF-8.
- Campos nuevos opcionales en JSON 2: `rotationWeights`, `queueFilters` y extensión de `scheduleOverrides`. La migración normaliza entradas, conserva excepciones válidas antiguas y descarta registros inválidos.

## Evidencia

- [CI técnico](https://github.com/Badfriend20/backlog_quest/actions/runs/48129189952): 181/181 pruebas, 41 archivos, build, arquitectura, texto, lint y formato. El workflow comprueba formato sin modificar archivos.
- [CI Chromium](https://github.com/Badfriend20/backlog_quest/actions/runs/48129190174): regresión general y fases 4 y 5. El escenario `scripts/smoke-phase5.mjs` comprueba filtros tras recarga, puntuación, simulación sin mutación, persistencia y restablecimiento de pesos, grupos y deshacer, teclado, arrastre táctil mediante eventos CDP, navegación desde canales, excepciones y conflictos, recurrencia intacta y descarga ICS.
- Pruebas de dominio: filtros, rotación, grupos, excepciones, migración y calendario. Capturas sintéticas de las vistas revisadas en Chromium.
- Pendientes de fase 7: Android físico/PWA instalada, auditoría de respaldos privados con código final, 1000 actividades, accesibilidad y regresión visual integral. En la revisión móvil se observó que el botón Deshacer del aviso puede partir la palabra; revisar ese detalle del componente compartido en fase 7.

Fase 6 no iniciada. Sin merge ni publicación.
