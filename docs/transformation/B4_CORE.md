# B4 · Núcleo del nuevo producto

Implementación aislada de 5.0.0-alpha.4 (contrato v6). No incorpora código ni
adaptadores v4, ni modifica main o el respaldo real.

## Mapa de implementación

- Biblioteca: `ui/library.tsx`, `activity-card.tsx`, `domain/library.ts`.
  Alta mínima, búsqueda, filtros, grid/lista, 36 elementos por página,
  selección y operaciones masivas de prioridad, archivo, restauración y copia.
  La copia crea identidad nueva para actividad, partes y accesos, sin historial,
  terminaciones ni planificación. Detalle único para relaciones y hechos.
- Edición: `ui/activity-detail.tsx`, `detail-editors.tsx`, `create-activity.tsx`.
  Metadatos separados de partes, accesos, progreso, dependencias, privacidad,
  objetivos y campos personalizados. Los registros de catálogo creados dentro
  de un acceso forman un mismo borrador, guardado en una transacción.
- Compatibilidad: `domain/compatibility.ts`. Tres ejes independientes:
  acceso (plataforma/método), recurso físico, entorno. Una colección vacía
  no obliga a inventar recursos. Ausencia no afirma "no aplica". Una regla
  específica precede a una general; se separa la elegibilidad de la mera
  compatibilidad. No se infiere transferencia de progreso.
- Catálogos: `application/catalogs.ts`, `ui/catalog-page.tsx`.
  Prioridad del recurso, inventario de entornos y reglas; cuatro operaciones
  diferentes con previsualización vinculada a espacio y revisión global.
  - **Fusionar** solo si el usuario confirma identidad real; destino conserva
    metadatos, une alias e inventario, remapea referencias y conserva snapshots
    históricos. Los conflictos de reglas no se resuelven sin confirmación.
  - **Transferir** solo referencias futuras cuyo contexto nuevo es elegible por
    acceso/recurso/entorno; no copiar reglas; informar las que se mantienen.
  - **Retirar** no borra hechos; deja de ser elegible en nuevas selecciones.
  - **Eliminar** limpia vínculos opcionales vivos y reglas afectadas; de existir
    ejecución abierta en uso, requiere resolverla o retirar en su lugar.
    Historial conserva IDs y snapshots. Mostrar todos los afectados por categoría.
    El usuario puede restaurar la revisión anterior mediante el mecanismo B3.
- Ejecuciones: `application/core.ts`, `ui/run-editors.tsx`,
  `ui/run-library.tsx`. Una autoridad; planificar, iniciar, pausar, continuar,
  resultado y crédito, registrar pasado, sesiones y métricas derivadas. Corregir
  contexto sin fabricar segmento ni alterar nombres congelados de otros ejes;
  cambiar de verdad exige continuidad explícita. Fecha pasada/duración ausente
  no se inventan. La preferencia de repetición no reescribe hechos.
- Settings: `ui/core-settings.tsx`. Términos de actividad, acceso, parte,
  equipo y entorno, etiquetas de prioridad y preferencias de privacidad;
  filtros guardados, plantillas desde actividad/acceso, objetivos de actividad;
  exposición progresiva de capacidades.

## Pruebas y estado de aceptación

`npm run validate:v5`: suite de contrato/repository más 18 pruebas B4 (73 totales).
Caso artificial compuesto desde fixture 07 (85 asignaciones futuras, 1 referencia
estructural, 1 histórica), merge preserva snapshot, transfer solo compatibles,
retirar, bloquear eliminación en uso, limpiar relaciones vivas, CAS, guardar
alta contextual atómica, duplicar sin historia, ciclo de ejecución y corrección,
sesiones opcionales. Sin datos privados.

`scripts/v5-b4-browser.mjs`: gate real añadido al workflow de transformación.
Se ejecuta en Chromium a 384 y 1280 (B2/B3 siguen cubriendo cinco anchos).
Prueba el flujo desde espacio vacío, cancelación, alta contextual, ciclo de
ejecución, importación de escenario sintético, preview 87 referencias,
confirmación, exportación y snapshots. Capturas y axe/targets. **CI inicial aprobado** (run 52385916158, commit 6b95df0, artefacto
18086929699): 10 capturas B4 revisadas, 384 y 1280, 85 referencias futuras
remapeadas y snapshot intacto, sin violaciones en axe/targets de los estados
probados. También B2/B3 aprobados. Se detectó el indicador de combinación
permitida en amarillo y se corrigió a verde; segundo gate pendiente para
los refinamientos de filtros, feedback y prioridad inline. No sustituye la
validación móvil física B6.

## Pendientes explícitos antes del cierre

- B4.06: resultados de navegador, completar casos AC-04–15 y regresión de
  capacidades, privacidad, copia/portabilidad, revisar consistencia de diálogo.
- B4.05: revisión de vocabulario completo (no todas las etiquetas restantes
  usan términos configurables), filtros guardados con intención,
  fecha, elegibilidad del contexto registrado y órdenes soportados en el
  refinamiento. Probar el conjunto de perfiles desde vistas vacías. Tema personalizado (D37) conservado, no se
  aplica aún; editor y comprobación contraste antes del corte. Plantillas aún
  usan prompt nativo; confirmar UX final. Agenda, planificación, rotación,
  objetivos de periodo y disposición de la cola tras cierre de partida son B5.
- B4.03: preferencia/selección de contexto futuro queda enlazada al plan de B5;
  el contexto previsto ya es visible como plan; selección/corrección
  histórica permite entidades retiradas. Excepciones incluidas en pruebas
  con oracle B1; faltan más recorridos de edición y verificación de perfil. No declarar
  B4 totalmente aceptado mientras existan estos gaps.
- No se ha decidido identidad de ninguna Ally. El usuario la confirma al fusionar.
  No hay conversión automática ni cambio de schemaVersion. Corte y respaldo
  real solamente B6.
