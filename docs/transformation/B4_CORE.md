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
permitida en amarillo y se corrigió a verde; segundo gate 52386748702 aprobado, artefacto 18087063448: diez capturas
revisadas nuevamente, refinamientos de filtros, feedback y prioridad inline. No sustituye la
validación móvil física B6.

## Refinamiento final B4.05–06

Base remota bfa974b: segundo CI **52386748702 aprobado**. Se amplía B4.05:

- Resolución centralizada de vocabulario en `ui/labels.ts`: perfiles General,
  Videojuegos, Lectura, Aprendizaje, Proyectos y Personalizado, y overrides
  por espacio. Identidades, estados, datos y JSON no dependen de nombres.
  Términos de misiones/estados secundarios y repetición de planificación
  se reservan para B5. Las explicaciones semánticas conservan términos
  canónicos cuando ayudan a comprender las relaciones.
- Plantilla de acceso/actividad: formulario en detalle (sin prompt nativo);
  no se copian hechos, IDs ni planificación. Guardar vistas y campos
  tipados/checklist/sesiones ya disponibles; prueba de exportación.
- D37: editor de tema por espacio, `domain/theme.ts` y `ui/theme-editor.tsx`.
  Paleta completa, deriva texto de botón y borde de control; valida
  contraste 4.5:1 texto/señales sobre superficies y 3:1 botón principal.
  Paletas importadas inseguras permanecen intactas con fallback Midnight.
  Se pueden cargar paletas guardadas como borrador; CRUD avanzado no entra
  en B4 (F56). No se afirma accesibilidad universal por comprobación de colores.
- 85/85 pruebas locales, lint, arquitectura, tipos, build y PWA aprobados.
  Gate B4 extendido para perfiles desde cero, lectura sin equipos, módulos,
  sesión y checklist, vocabulario, privacidad y filtro guardado, campo
  numérico, plantilla, tema válido/inválido y exportación/aislamiento.
  **Gate 52388171347:** B2/B3 y perfiles General/Lectura llegaron correctamente;
  lectura visual revisada. B4 se detuvo en checklist: `locator.check` no espera
  commit asíncrono de IDB. Se desactiva el control durante guardado; se espera
  confirmación, estado checked y exportación. Segundo intento 52389147008 llegó a personalización del sexto perfil tras
  verificar checklist persistido/exportado. Se detuvo en etiqueta del campo
  Colección, que decía Biblioteca: corregida. Tercer intento 52390078186 aprobado.

## Cierre técnico B4.05–06

- CI [52390078186](https://github.com/Badfriend20/backlog_quest/actions/runs/52390078186)
  sobre `267788532a01876f9c192612909d071862b7bd1c`: 85/85 tests, lint, arquitectura,
  tipos, build/PWA, prototipo autónomo y gates B2/B3/B4 aprobados.
- Evidencia 18090845428, artefacto `v5-browser-evidence`: 13 capturas B4
  revisadas, incluidas lectura, checklist aprendizaje y biblioteca custom a 384 px.
  Verificación real de seis perfiles vacíos, alta sin recursos inventados, lectura
  cerrada, módulo/sesión/checklist persistido e incluido en export, vocabulario
  y capacidades, rechazo de contraste inseguro, aplicación de tema válido,
  campo numérico, plantilla sin ejecuciones, privacidad, vista guardada y
  aislamiento tras cambiar de espacio. Gate también regresó creación contextual,
  ejecución, compatibilidad y fusión/impacto sintético de 85 referencias.
- Se cierra B4 en su alcance: no equivale a completar los AC que dependen de
  planificación o datos reales. Los nombres de entidades/colección en la
  confirmación de alta no siempre concuerdan con el vocabulario personalizado
  (ej. «Tarea agregado a la biblioteca»); registrar pulido de mensajes B5.
- B5: objetivos de periodo, agenda, disposición de cola, asignación automática/fija,
  ranking y deuda de uso, vocabulario de planificación. Rutas previstas e
  historial corregido ya distinguidos.
- B6: pruebas físicas, exportación parcial, prueba de actualización, conversión
  puntual y revisión del alcance CRUD avanzado de plantillas/temas (D31/F15/F56).
  No decidir identidad de ninguna Ally sin confirmación. Main y respaldo real
  intactos; no compatibilidad automática ni cambio de schemaVersion.
