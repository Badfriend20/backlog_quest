# Decisiones y cuestiones abiertas

Registro vivo. Una decisión aprobada por Alberto se distingue de una dirección de
diseño adoptada para investigar. Actualizar con fecha, motivo, implicaciones, bloques
afectados y referencia a criterios de aceptación; si se reemplaza, conservar trazabilidad
y señalar la sucesora. No inventar confirmaciones.

## Confirmadas por conversación

| ID  | Fecha         | Decisión                                                                                                                               | Implicación                                                                                                                           |
| --- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| D01 | 2026-12-24/25 | Único usuario y desarrollador; no mantener compatibilidad retroactiva ni migrador en runtime                                           | Adoptar mejor esquema; transformar último respaldo una vez fuera de la app, preservar hechos y consultar ambigüedades                 |
| D02 | 2026-12-28    | Rehacer aplicación desde cero, incluyendo modelo y JSON, después de dos renovaciones; retomar UI que gusta y corregir inconsistencias  | Construcción nueva (objetivo 5.0), no refactor incremental de 4.0.6 ni trasplantar pantallas/controladores/modelo legado completo     |
| D03 | 2026-12-28    | Mantener genérico para distintos espacios; identidad visual e intenciones actuales                                                     | Perfiles de uso diseñados desde el principio, no tema superficial sobre esquema exclusivo de gaming                                   |
| D04 | 2026-12-28    | Avanzar bloque 0 y dejar carpeta transformation con seguimiento detallado que sobreviva al chat                                        | Checkpoint persistente por bloque, todos los pendientes, router en AGENTS, evidencia, siguiente tarea e indicación de rama            |
| D05 | 2026-12-27/28 | Administración de prioridad, asignación futura, rotación y fijación sin agregar ruido; problema de recursos duplicados y 85 relaciones | Preservar esas intenciones en versión nueva; distinguir identidad física/entorno y diseñar operaciones en lote, no forzar Edición × N |
| D06 | 2026-12-28    | Dirección de reconstrucción aceptada: trabajo en rama nueva y corte solo al concluir; app anterior sigue operativa                     | Mantener main 4.0.6 funcional, no introducir nueva app parcial en producción; documentación puede entrar a main sin cambio de runtime |

## Direcciones de trabajo de B0 (a concretar en B1–B3)

- **D07:** actividad mínima sin hijos/catalogación artificial; lista futura opcional. Separar
  contexto disponible de uso real. Actividad/prioridad, recurso/prioridad de uso y
  ejecución/estado son conceptos únicos.
- **D08:** plataforma/acceso/recurso/entorno no se confunden. Compatibilidades reutilizables,
  excepciones explícitas y selección comprensible, no 466 relaciones manuales por defecto;
  no convertir compatibilidad histórica ambigua en afirmación falsa.
- **D09:** misión/agenda/historial/métricas son consultas sobre ejecución, no tablas
  mutables paralelas. Conservación de ámbitos, progreso, terminaciones explícitas y
  snapshots; registrar pasado sin inventar tiempo, fechas o contenido.
- **D10:** fusión de una identidad duplicada y transferencia a otra identidad son distintas.
  Referencias futuras, históricas y derivadas deben presentarse por separado.
  Retirar excluye nuevas sugerencias y conserva historia. Confirmación y recuperación
  según impacto, sin bloquear solo por uso histórico.
- **D11:** perfiles configuran capacidades y vocabulario; UI contextual, relaciones opcionales,
  espacios aislados, presets de ejemplo separados. No motor de plugins por si acaso.
- **D12:** navegación actual como punto de partida, componentes de identidad visual como
  candidatos a reaprovechar; diseño de tarjetas, selects, estados, feedback común y 44 px
  se valida en B2, no congelar el layout anterior.
- **D13:** local-first/PWA sin cuentas/backend, storage elegido por transacciones y recuperación.
  Una fuente de verdad, estado efímero separado, todos los comandos persistentes validan
  y confirman la escritura. Recomendaciones puras sin reordenamiento automático.
- **D14:** ruta `transformation/v5`, objetivo app 5.0 y candidato schema 6; nombre/versión
  exacta del formato se decide en B1. Documentos de la transformación son extraídos y
  mantenidos como nueva fuente de trabajo; docs viejos, fuentes y pruebas como referencia.
- **D15:** clasificación 68 capacidades; extensiones no deben duplicar producto por acumulación.
  Resolver explícitamente cada Ext. antes del corte; datos reales se preservan aunque
  se difiera la UI. No prometer traslado exacto de preferencias sin análisis.

## Cuestiones abiertas accionables

| ID  | Resolver en | Decisión pendiente / criterio                                                                                                                                                                                                                                       |
| --- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q01 | B1          | Ámbitos de contenido, cuándo una terminación cuenta como actividad completa y cómo representar agregados conocidos sin ejecución individual.                                                                                                                        |
| Q02 | B1          | Estados independientes de disponibilidad/intención/ejecución; si una prioridad personalizada es categoría visual o valor ordinal semántico; normalizar lista/pin cuando se retira una entrada.                                                                      |
| Q03 | B1          | Representación de acceso/licencia, edición, canal, recurso, entorno; compatibilidad heredada/inclusiones/exclusiones; distinguir desconocido, sin restricciones, no aplicable e incompatible sin combinatoria.                                                      |
| Q04 | B1          | Continuidad de progreso entre accesos, corrección vs cambio real; sesión vinculada a recurso/entorno y fecha real no inferida.                                                                                                                                      |
| Q05 | B1          | Semántica de merge/transfer/retire/delete (incl. preferencias, filtros, plantillas, activos, cerrados y aliases); estrategias de transacción y recuperación.                                                                                                        |
| Q06 | B1          | Export JSON canónico, granularidad de ID, configuración portable vs UI efímera, schema/digest, errores e integridad; perfiles y aislamiento.                                                                                                                        |
| Q07 | B1/B2       | Qué capacidades opcionales incluir en cada perfil; cuáles de F02/F15/F16/F17/F36–38/F46/F49/F50/F56/F61 son útiles antes del corte, y cómo preservar datos existentes sin UI prematura.                                                                             |
| Q08 | B2          | Navegación, compactación/jerarquía de tarjetas, editor contextual, alta de relaciones, mensajes de error y gestión por grupos; probar prototipos antes de congelar controles.                                                                                       |
| Q09 | B3          | Elegir tecnologías de persistencia (incl. transacción, concurrencia de pestañas, cuota y backup), store, estructura modular, pipeline de validación y vía de revisión previa compatible con Pages y móvil.                                                          |
| Q10 | B5          | Fórmula, pesos y explicación de ranking, deuda y diversidad; usando pruebas de uso real, preferencias y reglas de bloqueo, sin copiar números actuales por contrato.                                                                                                |
| Q11 | B6          | Obtener respaldo más reciente; confirmar si los registros equivalentes representan realmente el mismo equipo (incluida laptop), qué equipo antiguo se retira/vende, prioridades y compatibilidades dudosas. No decidir en B0 ni reescribir historia de otro equipo. |
| Q12 | B6          | Corte de claves y recuperación previa, estrategia de rollback, validación del último JSON convertido, revisión móvil y aceptación de diferencias antes de publicar.                                                                                                 |

Las preguntas Q01–Q06 son trabajo del B1; si una implicación de producto no se puede
resolver razonablemente con el contexto, consultar a Alberto con ejemplos concretos
y no adivinar hechos sobre sus dispositivos, propiedad o progresos. Q11 depende de
datos finales y **no bloquea** el diseño neutral del modelo.
