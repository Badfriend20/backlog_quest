# B6.04 · gate integral del corte 5.0

Fecha: 29-12-2026. Rama: transformation/v5. Base: 559d2e8683422e41b0857f4bfbbb7b3d9314a15d.
Contrato v6 sin cambios; runtime 5.0.0-alpha.5, **no release ni producción**.
Esta evidencia es técnica y sintética salvo el round-trip privado local de AC-27.

## Matriz de los 30 AC

«Técnico» significa evidencia de implementación/regresión, no garantía de todos
los dispositivos. «Parcial» conserva explícitamente el trabajo pendiente en el AC.
Los gates históricos, pruebas de dominio y de navegador se complementan; no se
presenta una captura como prueba de transacción. Consultar ACCEPTANCE, B4_CORE,
B5_PLANNING y B6_RECONCILIATION para los escenarios detallados.

| AC | Estado técnico | Evidencia y límites |
| --- | --- | --- |
| 01 | Aprobado | Alta mínima, persistencia y no invención (B3/B4). |
| 02 | Aprobado | Seis perfiles aislados y alta contextual (B4). |
| 03 | Aprobado | Capacidades/vocabulario, preservación e identidad (B4). |
| 04 | Aprobado | Altas anidadas atómicas, cancelación y compatibilidad (B4/B6.01). |
| 05 | Aprobado | Partes, múltiples accesos, edición puntual y referencias (B4/B6.01). |
| 06 | Aprobado | Ejecución como hecho único, plan sin empezar, agenda (B4/B5). |
| 07 | Aprobado | Pausar/reanudar, ámbitos diferentes y continuidad explícita (B4). |
| 08 | Aprobado | Corrección vs cambio real, snapshots, pasado sin fecha (B4/B6.01). |
| 09 | Aprobado | Créditos, repeticiones, abandono, sesiones sin invención (B4/B6.01). |
| 10 | Aprobado | Identidad física y compatibilidad central, reglas y no aplica (B4/AC-27). |
| 11 | Aprobado | Bloqueo/desconocido, excepción y asignación explicada (B4/B5). |
| 12 | Aprobado | Preview, fusión, 85 referencias, deduplicación, recuperación (B4). |
| 13 | Aprobado | Reasignación solo futura, retiro y preservación histórica (B4). |
| 14 | Aprobado | Referencias de catálogo, restricción viva, retiro y resolución (B4). |
| 15 | Aprobado | Renombrar/fusionar explícitamente, conservar snapshots (B4). |
| 16 | Aprobado | Borradores, cancelación, cuota, CAS, recuperación, import inválido (B3/B4/B6). |
| 17 | Aprobado | Orden absoluto, pin, prioridades/asignación independientes, arrastre/teclado (B5/B6.01). |
| 18 | Aprobado | Seleccionar filtrados en varias páginas, preview, cambios atómicos (B5/B6.01). |
| 19 | Aprobado | Ranking determinista, deuda física, pesos, filtros, diversidad (B5/B6.04); calibración personal en uso. |
| 20 | Parcial | Cinco anchos, seis temas, textos largos, sin overflow; targets medidos con tolerancia de 1 px; revisión física pendiente. |
| 21 | Parcial | Foco, Back/Escape, teclado, reflow 200%, axe; no simulación de lector de pantalla/teclado físico real. |
| 22 | Parcial | Rutas principales, edición, ajustes/catálogos y feedback en navegador; revisión física/ergonómica pendiente. |
| 23 | Aprobado | Espacios, ejemplos, copia selectiva, archivar/vaciar, preview y restauración (B3/B6.01). |
| 24 | Parcial | IDB, cuota, import/export, corrupción, offline y actualización entre dos builds reales; actualización instalada física pendiente. |
| 25 | Parcial | Privacidad en Inicio/Biblioteca/Lista/Plan/Historial/relaciones, advertencia full backup; exportación parcial diferida Q07. |
| 26 | Aprobado | Gates TS, arquitectura, comandos y ranking puro; fuente única y contrato no legacy. |
| 27 | Aprobado técnico | Conversión puntual, auditoría privada preservada; dry-run y round-trip UI/IDB/export exacto repetidos después del gate. |
| 28 | Pendiente | No hay release ni corte, rollback/publicación y prueba física B6.05–06/Q12. |
| 29 | Aprobado en alcance | Franja/fecha, conflicto explícito, excepción, pausa, plan sin horario; ICS diferido Q07. |
| 30 | Aprobado en alcance | Presets, objetivos, sesiones, tema básico y export coherentes; extensiones avanzadas Q07 no parte del corte. |

## Ejecución local y mediciones

- `npm run validate:v5`: formato del runtime, lint, TypeScript, arquitectura,
  118 pruebas runtime y 5 conversión, build y presupuesto. No cambio de schema.
- `scripts/v5-b6-integral-browser.mjs`: Chromium a 360/384/412/768/1280;
  claro/Midnight/Graphite/Forest/sistema y custom a 384. 71 capturas sintéticas;
  axe WCAG2 A/AA y WCAG2.1 AA en flujos principales (71 capturas incluyen
  controles de geometría, no todas ejecutan axe). Reflow al 200% en rutas y ajustes:
  no overflow horizontal; nombres largos de navegación pueden abreviarse,
  conservan nombre accesible. Revisadas muestras visuales de los cinco tamaños
  y 200%. No se declara conformidad WCAG integral.
- Fixture grande: 1.000 actividades, 2.000 partes, 2.000 accesos, 250 ejecuciones
  históricas, 250 sesiones, 1.000 posiciones de Lista. Chromium local 384×854:
  entrada/importación y selección 426 ms; búsqueda 16/12/23 ms;
  sugerencia/navegación 202/154/147 ms; alta 219 ms; reload 1.119 ms.
  Límites de regresión conservadores: <8 s entrada, <3 s filtro/ranking, <5 s
  guardado/reload. Repeticiones no son percentiles ni garantía de hardware físico.
- `scripts/v5-b6-update-browser.mjs`: dos builds reales con marca de versión QA,
  SW waiting, segunda pestaña con borrador bloquea actualización, borrador intacto,
  cierre de esa pestaña y aplicación explícita, exportación exacta, rutas lazy offline.
  El script no instala una versión en el móvil ni modifica la versión de release.
- AC-27: repetición local importación UI, IndexedDB, reload y export del último
  archivo v6 privado semánticamente exacto, ambos originales byte a byte intactos.
  Se bloquearon peticiones externas, sin títulos/logs/capturas privadas; dry-run
  del conversor confirma integridad, cero revisiones pendientes y fijos incompatibles.
  No generar otro respaldo ni volver a fusionar.

## Carga y seguridad de actualización

| Métrica | B6.01 | B6.04 | Límite |
| --- | ---: | ---: | ---: |
| JS inicial raw (KiB) | 478.83 aprox. | 429.93 | 450 |
| JS inicial gzip (KiB) | 138.74 aprox. | 127.05 | 150 |
| Shell total inicial (KiB) | no medido por separado | 468.69 | 500 |
| Precache offline completo (KiB) | 572.32 | 577.27 | 600 provisional |

Se separaron rutas activadas bajo demanda, tarjetas y objetivos compartidos;
el manifest de Vite define cierre estático de la entrada. El gate
`scripts/v5-budget.mjs` comprueba que todos los chunks del manifest estén en
precache. La caché completa **no se reduce**: aumenta ~4.95 KiB; no confundirla
con el shell inicial, que sí cumple el límite de 500. Se fija un presupuesto
provisional adicional de 600 KiB para offline completo, no se relaja el de
shell ni se abandona capacidad offline. Chunk lazy = descarga de red durante
precache inicial PWA, no parte de ejecución síncrona de la entrada.

El SW consulta solo número de ventanas del mismo scope, no transmite URLs ni
borradores. Aplicar exige un cliente, ningún borrador/operación/modal bloqueante
y confirmación explícita; las demás pestañas no se recargan silenciosamente.
Se corrigió exposición del título de dependencia privada y anuncio duplicado
de error de importación; se preindexa Lista en filtros de biblioteca.

## Puerta de corte

No se añaden diferimientos a Q07. B6.04 tiene gate local y CI [52560556272](https://github.com/Badfriend20/backlog_quest/actions/runs/52560556272) aprobada sobre b766561; 118+5 tests, B2–B6 en Chromium. También pasaron de nuevo localmente las regresiones B3/B4/B5/B6.01 y actualización. La aceptación física/Q12 permanece abierta. Se recomienda
preview HTTPS en origen/scope aislado con datos sintéticos y carga manual del
respaldo privado solo por Alberto, sin publicarlo; alternativa prueba local,
o corte controlado con rollback previamente acordado. No publicar un build
parcial ni tocar main sin acuerdo. B6.05 prepara backup/release/rollback;
B6.06 solo después de autorización de corte. Registrar resultados físicos aparte.

Evidencia posterior al gate B6.04: [B6_RELEASE.md](B6_RELEASE.md) registra corte 5.0.0, CI del candidato y prueba HTTP/Chromium en producción aprobadas; AC-28 técnica/publicación verificada, prueba física y cruce real de worker legacy no disponibles por Q12. No se altera retrospectivamente el resultado de este checkpoint.
