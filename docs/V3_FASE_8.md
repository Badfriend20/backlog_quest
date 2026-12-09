# Fase 8 — Expansiones funcionales y regresión de fase 7

Rama `v3-renovacion`; sin merge ni publicación.

## Funcionalidades

- Campos personalizados tipados: texto, número, fecha, booleano y selección. Los datos antiguos conservan sus valores de texto. Los tipos numéricos y booleanos usan cadenas validadas para no romper el esquema 2.
- Progreso cuantificable por actividad: unidad, valor actual y meta independientes y opcionales; no se infiere avance. Se conserva al exportar/importar y al fusionar explícitamente. Duplicar una actividad conserva la unidad y la meta, pero no el avance.
- Objetivos mensuales y anuales: minutos de sesiones reales, número de sesiones o recorridos terminados/completados. Los resultados se recalculan a partir del historial; no son instantáneas inmutables. Respeto a la configuración de privacidad y presentación en Inicio.
- Espacios: duplicación, vaciado con respaldo anterior, archivado/restauración y eliminación confirmada únicamente después de archivar. Principal y espacio activo protegidos. Los espacios nuevos no sobrescriben otros; se conservan archivados y respaldos en el conjunto. Exportación de espacios guardados sin intentar escribir de nuevo para recuperación. Las rutas de navegación quedan asociadas al espacio.
- Exportación parcial `backlog-quest-partial` versión 1: actividad y dependencias transitivas, catálogos o preferencias generales. Vista previa y aplicación expresa. Las actividades privadas requieren permiso explícito. No se incluyen misiones, agenda, bitácora ni actividades ajenas; no se incluyen plantillas, filtros guardados ni objetivos en el conjunto de configuración. La importación combina y rechaza conflictos sin reemplazar toda la colección.

## Evidencia técnica

El corte `c13ad5d2b971c69c42beb15f1a241589741d29ca` aprobó [CI técnico](https://github.com/Badfriend20/backlog_quest/actions/runs/48189890421): 207 pruebas en 50 archivos, compilación, arquitectura, texto, ESLint y Prettier. Los commits siguientes amplían pruebas de almacenamiento y navegador y requieren su propia validación. No declarar aprobado un CI pendiente o fallido.

## Auditoría privada del migrador

Ejecutada localmente con el paquete compilado de ese corte, sin subir respaldos, títulos, notas, identificadores ni capturas. Los cambios posteriores de almacenamiento y pruebas no modifican el migrador.

| Respaldo   | Actividades | Modalidades | Contenidos | Recorridos | Misiones | Errores | Advertencias |
| ---------- | ----------: | ----------: | ---------: | ---------: | -------: | ------: | -----------: |
| 2026-10-23 |         122 |         157 |        125 |         45 |        9 |       0 |            4 |
| 2026-12-08 |         124 |         159 |        127 |         47 |       10 |       0 |            6 |

En los dos casos se conservan los identificadores y su orden (también los anidados), las entradas de la lista, los registros de bitácora y todos los campos del historial cerrado. El round-trip JSON es idempotente. Las advertencias son exactamente las que existían antes de migrar. No se audita aquí un tercer archivo adaptado no localizado.

La regresión Chromium de fases 0–7 volvió a aprobarse en [ejecución 48190096766](https://github.com/Badfriend20/backlog_quest/actions/runs/48190096766): 29 escaneos axe sin infracciones detectadas, 28 vistas sin desbordamiento, escenario de 1000 actividades y PWA/offline aprobados. El nuevo escenario de fase 8 se detuvo por el nombre accesible de un selector; se añadieron nombres explícitos y corresponde repetirlo.

En el corte `9fcf8b8`, [CI de navegador](https://github.com/Badfriend20/backlog_quest/actions/runs/48190731248) aprobó la regresión completa y el escenario específico de fase 8. [CI técnico](https://github.com/Badfriend20/backlog_quest/actions/runs/48190731226) aprobó 209/209 pruebas, compilación, arquitectura, texto y ESLint; solo falló el formato de una llamada en el script de aceptación, corregido en el siguiente commit.

El usuario indicó que la validación manual se realizará en GitHub Pages tras el merge a main, por lo que Android físico queda como aceptación posterior al despliegue, sin bloquear el desarrollo de la fase 9.

## Cierre automatizado y aceptación física

- Cierre automatizado confirmado: [CI técnico](https://github.com/Badfriend20/backlog_quest/actions/runs/48197815273) y [Chromium](https://github.com/Badfriend20/backlog_quest/actions/runs/48197815277) aprobados, 209/209 pruebas. La aceptación física se mantiene en fase 9.
- Verificar errores de cuota/denegación y recuperación en Android físico, navegación Back, instalación PWA, TalkBack, zoom, teclado, rotación y actualización. Seguir el [guion manual de fase 7](V3_FASE_7.md).
- Fase 9 publicada con aprobación del usuario: [PR #1](https://github.com/Badfriend20/backlog_quest/pull/1) y [despliegue](https://github.com/Badfriend20/backlog_quest/actions/runs/48199151172) aprobados.
