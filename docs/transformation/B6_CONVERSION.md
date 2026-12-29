# B6 · Reconciliación y conversión puntual (B6.01–03 cerradas técnicamente)

La rama de transformación sigue aislada; no se promociona a main ni se modifica el
almacenamiento v4. La conversión se ejecuta contra una copia privada fuera del repo.
No contiene respaldos, nombres de actividades, identificadores de equipos reales ni
decisiones privadas de asignación en Git. Toda configuración de mapeo se proporciona
localmente y debe confirmarse antes de escribir un nuevo JSON.

## Reconciliación B6.01: revisar antes de aceptar el corte

Esta matriz inicia la conciliación del inventario F01–F68. Los gates B2–B5 documentan
evidencia de los recorridos implementados, no prueban equivalencia de todas las
operaciones históricas. Los grupos con huecos requieren una decisión o implementación
antes del corte; los criterios AC de B6 permanecen abiertos.

| Inventario     | Evidencia/estado actual                                                                      | Revisión de salida B6.01                                                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F01–05         | Inicio, módulos, navegación y búsqueda en biblioteca (B3/B5)                                 | F04: búsqueda global y alta rápida, Ctrl/⌘+K y Alt+N implementados; queda restauración de navegación F05                                                |
| F06–14, F18–19 | Alta, edición, biblioteca, prioridad, relaciones, partes, progreso, operaciones en lote (B4) | Revisar cada acción de edición/duplicado, filtros y eliminación/retirada con sus impactos                                                               |
| F15–17         | Presets, vistas guardadas, campos/checklist (B4)                                             | Confirmar edición avanzada y reglas de datos; conservar presets convertidos                                                                             |
| F20–29         | Catálogos, acceso, entorno físico y compatibilidad (B4)                                      | Verificar operaciones de catálogo, etiquetas por método, creación/reparación contextual y conteos con datos reales                                      |
| F30–35, F39    | Ejecución única, estados, contexto, terminación, historial (B4/B5)                           | Revisar todas las transiciones y filtros de historial, corrección y feedback                                                                            |
| F36–38         | Sesiones reales, progreso y metas (B4/B5)                                                    | Temporizador, CSV/gráficas y reportes avanzados son extensiones; no confundir duración planificada con uso real                                         |
| F40–45         | Cola, orden exacto, pin, selección, asignación, ranking (B5)                                 | F41/F45: arriba/abajo, arrastre con ratón/táctil y teclado, mitad/tercios/final implementados sobre orden absoluto; mantener validación integral B6.04  |
| F46–50         | Pesos, agenda, perfiles, conflictos, plantillas y cantidad (B5)                              | F48/F50: semana y posición al aplazar efectivas; simulador e ICS diferidos por confirmación; verificar carga estimada, presets y ayuda restantes        |
| F51–55, F57–60 | Espacios, copia, archivo, vocabulario, temas, demo separada y respaldo completo (B3/B4)      | F53/F63: vaciado/eliminación protegidos; F58: índice con búsqueda. Revisar reutilización selectiva, opciones de presentación y escenarios de privacidad |
| F56, F61       | Editor de paletas y backup íntegro (B3/B4)                                                   | CRUD/importación avanzada de temas y portabilidad parcial diferidos explícitamente; no perder datos                                                     |
| F62–66         | Persistencia, recuperación, feedback, PWA offline y actualización preparada (B3–B5)          | Validación física de teclado/táctil, alcance de recuperación y actualización entre releases/rollback B6                                                 |
| F67–68         | Mecanismos históricos excluidos por D02/D24                                                  | Mantener lector canónico exclusivo v6; herramienta offline separada, sin estado espejo                                                                  |

### Segundo checkpoint de B6.01

**Q07, confirmación de Alberto (28-12-2026):** priorizar el núcleo y aplazar únicamente
las extensiones avanzadas indicadas: simulador de rotación (F46), temporizador de
sesiones (F36), gráficas/CSV (F37), ICS (F49), gestión avanzada/importación/exportación
de temas (F56), portabilidad parcial (F61). Se conservan datos, presets, pesos de
rotación, agenda, respaldos íntegros y las preferencias convertidas. La tarea diferida
se reevalúa después de 5.0; para importación parcial se exige preview y cierre de
dependencias. No se difieren F02/F15/F16/F17/F38/F50 por silencio, ni la parte básica
de F36/F37/F46/F49/F56/F61.

Cambios comprobables en este checkpoint:

- F04: barra superior con búsqueda y alta rápida, Ctrl/⌘+K y Alt+N, inhibidos en
  diálogos y guardado; usa el buscador y editor existentes, no un segundo motor.
- F41/F45: cálculo puro de destino absoluto de Lista, botones subir/bajar,
  mitad/dos tercios/final, control de arrastre por puntero y flechas del teclado en
  Manual. No mueve puestos fijos; no cambia prioridad, asignación o registros.
  El arrastre opera entre filas visibles; para destinos fuera de página se usa
  posición exacta o accesos rápidos. La sugerida nunca reordena sola.
- F48/F50: inicio lunes/domingo para vista semanal y Hoy; conversor remapea domingo
  legacy 0 a ISO 7. El aplazamiento guarda intención/fecha y mueve a posición
  configurada (siguiente hueco libre, o último libre); un pin sigue fijo. No se
  reescribe historial; el respaldo privado ya convertido no se toca.
- F53/F63: vaciar únicamente el espacio activo conserva catálogos/preferencias;
  eliminar requiere archivo previo y no estar activo. Confirmación exacta de nombre,
  descarga preparada y confirmación explícita de guardado; operación atómica y
  revisión anterior recuperable. No se ejecuta en datos reales.
- F58: índice/buscador de configuración sensible a capacidades, búsqueda sin
  acentos y foco en la sección existente; no duplica editores.

Validación local del checkpoint: `npm run validate:v5` (110 runtime + 5
conversión) y `scripts/v5-b6-browser.mjs` en 384×854 y 1280×854. Arrastre real
por eventos CDP táctiles/ratón, teclado, búsqueda y alta desde Inicio, índice,
preferencias, reflujo horizontal al 200%, backup previo, confirmación y recarga
IndexedDB con fixture sintético; cero errores de página. La prueba queda en CI
sin datos privados. No equivale a gate integral B6.04 o aceptación física.

**Cierre técnico B6.01 (29-12-2026):** matriz individual de las 68 capacidades,
decisiones, evidencia y límites en [B6_RECONCILIATION.md](B6_RECONCILIATION.md).
Se concluyen las diferencias abiertas de núcleo: navegación/filtros, acciones
de actividad y ejecución, presets/checklists, imágenes, relaciones inline,
historial y uso real, agenda estimada, reutilización de configuración, privacidad
y recuperación. Q07 conserva únicamente los diferimientos acordados. Validación
local 118 + 5 pruebas y ambas regresiones B6.01 (384/1280). No sustituye B6.04,
aceptación física, comparación integral ni estrategia de rollback. No se modificó
el JSON privado ya convertido.

## B6.02: herramienta puntual (cerrada)

- `scripts/v5-conversion.mjs`: función pura de transformación, sin I/O, no importada por
  el runtime; formatos desconocidos, referencias sin resolver, conflictos de agrupación,
  campos no soportados o capacidades opcionales no vacías de forma no implementada fallan
  explícitamente. IDs deterministas por tipo y dueño, no por coincidencia de nombre.
- `scripts/v5-convert.mjs`: CLI local. Antes de escribir valida lectura/exportación exacta
  por lector 4.0.6, integridad y el importador/commit de contenido/exportador de v5,
  relectura canónica, compatibilidad de asignaciones fijas y hash del original. No
  escribe durante la prevalidación. Solo genera dos archivos nuevos, fuera del repo,
  si el plan está confirmado, no hay revisiones abiertas ni asignaciones fijas
  incompatibles. No sobrescribe origen ni destino.
- `scripts/v5-conversion.test.mjs`: cinco pruebas sintéticas con equipos distintos,
  alias, historia, crédito, fechas desconocidas, domingo, políticas y errores. Integradas
  en `npm run validate:v5`. No se añaden datos personales a tests, CI o Pages.

### Configuración privada

Usar un archivo de plan local fuera del repo, con las propiedades que se ilustran aquí
con datos inventados:

```json
{
  "spaceId": "new-space",
  "confirmed": false,
  "environments": [{ "id": "env-a", "name": "Sistema A" }],
  "groups": [
    {
      "id": "hardware-a",
      "name": "Equipo A",
      "sources": [{ "id": "old-a", "environment": "env-a" }],
      "priority": "normal"
    }
  ],
  "virtualResources": [
    {
      "id": "old-software",
      "targets": [{ "group": "hardware-a", "environment": "env-a" }]
    }
  ],
  "platformContexts": [{ "platformId": "old-platform", "environments": ["env-a"] }]
}
```

Cada recurso antiguo debe aparecer exactamente una vez como origen físico o virtual;
`environment: null` significa que no aplica un entorno separado. Varias fuentes
físicas se agrupan **solo por decisión explícita**, no por similitud. El campo opcional
`priority` resuelve discrepancias dentro de la agrupación; el software con más de un
host conserva sus políticas, pero una referencia histórica que no identifica host se
envía a revisión. `platformContexts` restringe únicamente entornos explícitos
confirmados, no amplía compatibilidades. No se cambia un hecho histórico al cambiar
reglas futuras. No copiar mapeo real en Git.

```sh
node scripts/v5-convert.mjs /ruta/privada/original.json /ruta/privada/plan.json
# Sólo tras decidir y confirmar el plan, y revisar las diferencias:
node scripts/v5-convert.mjs /ruta/privada/original.json /ruta/privada/plan.json --write /ruta/privada/convertido.json /ruta/privada/auditoria.json
```

Sin `--write` solo se muestran conteos y estado. El informe privado de la conversión
incluye correspondencias de identidades, campos antiguos que carecen de equivalente
ejecutable, exclusiones confirmadas, excepciones y hash. Los valores de preferencias
por acceso, continuidad y estados antiguos no generan nuevas ejecuciones, fechas o
sesiones. Se conserva la nota original y la información de continuidad conocida; el
informe retiene el valor original, incluso si la nueva UI usa otro eje. El catálogo
de franjas separa identidades por perfil y traduce los domingos 0 del legado a 7 ISO.
No se interpreta un aplazamiento pasado como fecha de reanudación futura.

Límites explícitos: por ahora se admite un espacio de origen v5, no un paquete legacy.
Se rechazan colecciones guardadas, vocabulario personalizado, temas guardados, metas
por periodo y campos personalizados tipados no vacíos hasta modelar su equivalencia;
requiere ampliar la herramienta si aparecen. No se recupera dato que el origen no
registró. La verificación CLI es del runtime puro; la recarga real local se registra en B6.03.

## B6.03: conversión privada del respaldo vigente (cerrada técnicamente)

Prevalidación inicial sin escribir salida; después se confirmaron las decisiones
accesorias con Alberto y se generó la salida nueva y su auditoría privada. Original leído y vuelta exacta por lector legacy; importación, validación,
exportación y relectura por comandos v6 aprobadas. La comparación concilia cada actividad
y sus recorridos (no solo totales); las 10 asignaciones fijas resultaron compatibles en
la conversión final después de aplicar restricciones confirmadas. Resultados agregados sin datos personales:

| Concepto                                             | Antes | Después |
| ---------------------------------------------------- | ----: | ------: |
| Actividades                                          |   124 |     124 |
| Partes                                               |   127 |     127 |
| Accesos                                              |   159 |     159 |
| Ejecuciones                                          |    49 |      49 |
| Créditos de actividad (incluye agregados existentes) |    46 |      46 |
| Créditos explícitos de parte                         |     5 |       5 |
| Cola                                                 |   124 |     124 |
| Eventos                                              |    50 |      50 |
| Presets                                              |    11 |      11 |
| Registros de recurso / físicos                       |    10 |       6 |
| Plataformas                                          |     9 |       9 |

CI [52442565417](https://github.com/Badfriend20/backlog_quest/actions/runs/52442565417) aprobada sobre primer checkpoint 3e16f53 (regresión B2–B5 y nuevas pruebas de conversión).

Suite local: `npm run validate:v5` aprobada (106 tests de runtime + 5 de
conversión, lint, tipos, arquitectura y build PWA). Se corrigió una prueba B5
dependiente del reloj real para que utilice la fecha de sus fixtures. No se
alteró la lógica de fechas del producto. Gate integral de navegador B6.04 y aceptación física
siguen pendientes; permanece aviso de tamaño del bundle de B5.

Se crearon dos archivos privados nuevos (respaldo canónico v6 y auditoría)
y se guardaron por vía autorizada. La auditoría incluye el plan confirmado para repetir
la conversión, sin versionarlo en Git. El hash del original permanece idéntico;
no hay excepciones pendientes ni asignación fija incompatible. La información
legacy sin equivalente ejecutable se conserva en el informe privado, no se promete
que todo campo tenga ahora control en UI.

Prueba adicional de recarga: binario Chromium 158.0.1 temporal fuera del repo
(el ejecutable de sistema no existía), Playwright local, vista de 384×854.
Se abrió el build aislado, importó el respaldo privado vía formulario, confirmó
el guardado real en IndexedDB, recargó la página y exportó el mismo espacio por UI.
La comparación JSON profunda fue exacta, sin errores de aplicación. Se bloquearon
solicitudes externas y no se crearon capturas ni se enviaron datos a CI.
Este gate no equivale a revisión visual completa, accesibilidad, aceptación física
ni prueba de actualización entre releases.

## Siguiente paso

B6.04: validación integral de AC, regresión en navegador, accesibilidad y rendimiento.
B6.01–03 cerradas técnicamente para el respaldo vigente; si se modifica, repetir la
conversión con el plan privado confirmado y validar diferencias. B6.04–06:
validación integral, estrategia de aceptación/rollback y publicación acordada;
mantener main estable. No repetir B0–B5.

B6.04: repetido dry-run y round-trip privado real tras optimización, original y salida intactos. [B6_GATE.md](B6_GATE.md) documenta gate, Q12 y próximos pasos.
