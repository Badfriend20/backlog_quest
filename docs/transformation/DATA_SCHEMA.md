# B1 · Contrato de datos v6

**Versión de aplicación objetivo:** 5.0. **Formato:** backlog-quest-space, schemaVersion: 6.
Paquete explícito de espacios: backlog-quest-bundle, versión 6. Las dos formas están
definidas en [space-v6.schema.json](contract/space-v6.schema.json), JSON Schema Draft
2020-12. Contrato de diseño, no lector de la aplicación. Solo el nuevo runtime que se
construirá en B3 lo consumirá; 4.0.6 sigue leyendo su propio v5. No migración automática.
Si encontramos un modelo mejor durante B2/3, actualizar contrato y decisión; todavía
no hay usuarios ni datos de producción en v6.

## 1. Documento y alta mínima

```json
{
  "format": "backlog-quest-space",
  "schemaVersion": 6,
  "space": { "id": "space-example", "name": "Mis pendientes" },
  "settings": { "profile": "generic", "capabilities": [] },
  "catalogs": {
    "resources": [],
    "environments": [],
    "platforms": [],
    "accessMethods": [],
    "slots": []
  },
  "activities": [
    {
      "id": "a-example",
      "title": "Organizar documentos",
      "priority": "normal",
      "availability": "unrestricted",
      "parts": [],
      "accesses": [],
      "executions": [],
      "sessions": []
    }
  ],
  "planning": { "queue": [] },
  "events": []
}
```

Entrada humana: nombre. El comando de alta genera ID, prioridad, no barrera registrada y
arrays vacíos. La persona no escribe JSON ni necesita crear catálogos. El documento
normalizado siempre incluye las colecciones raíz y las cuatro de actividad (sin
null ni ausencia de arrays base). Ausencia de campo opcional tiene semántica definida,
no es valor vacío por accidente. Exportar no materializa proyecciones o datos inexistentes.

| Sección               | Fuente de verdad                                                                                                  |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| format, schemaVersion | Identidad del contrato, sin claves de versiones históricas                                                        |
| space                 | ID, nombre, timestamps reales opcionales, notas/source, archivo opcional; identidad de espacio no es su nombre    |
| settings              | Perfil, capacidades, preferencias portables, etiquetas/temas/presets/filtros guardados/objetivos elegidos         |
| catalogs              | Plataformas, recursos físicos, entornos, métodos de acceso, franjas: IDs vivos/retirados, compatibilidad          |
| activities            | Metadatos, gate global, disponibilidad, prioridad, partes/accesos/ejecuciones/sesiones propias y hechos conocidos |
| planning.queue        | Una intención ordenada opcional por actividad; preferencia/asignación, pin y franja; posición calculada           |
| events                | Bitácora narrativa de decisiones/correcciones opcional, no estado ni fuente de terminación/uso                    |

Paquete: `{"format":"backlog-quest-bundle","schemaVersion":6,"spaces":[ ...documentos íntegros... ]}`.
Cada espacio conserva su metadata (incl. archived), IDs locales y relaciones completas;
IDs de espacio distintos, ningún enlace cruzado. Importar no sustituye espacio activo
sin preview y elección de destino. Si se duplica se generan nuevos IDs según operación;
un documento idéntico importado no se fusiona por nombre. La selección de espacio
activo y ruta de pantalla es estado local de aplicación, no parte de este paquete.

## 2. Campos, autoridad y opcionalidad

Los tipos exactos, enumeraciones, propiedades requeridas, alternativas y condiciones
se consultan en el schema. El mismo documento canónico se lee/escribe y utiliza en
dominio; los selectores pueden construir DTO de lectura efímeros, nunca un segundo
store editable/serialize de entidades espejo.

### Identidad y catálogos

- Identificadores opacos no vacíos (hasta 128 caracteres, alfanumérico inicial y
  después alfanumérico/punto/guion/guion bajo/dos puntos). Generación nueva segura
  (UUID/estrategia B3), sin significado derivado del título, índice u orden. Únicos
  transversalmente en un espacio, incluso plantillas/objetivos/eventos/sesiones.
  ID de espacio único en paquete; duplicación a otro espacio reidentifica referencias
  internas según mapa, no crea enlaces externos. B6 puede conservar IDs existentes si
  no colisionan; mapa documentado si debe cambiar alguno. No reciclar IDs eliminados.
- Cada catálogo `id,name`, opcional aliases no vacíos, retired (omitido=false), notes,
  cover; recurso también priority obligatoria y kind/ environmentIds opcionales.
  Plataforma admite compatibility, método displayLabel/hideLabel (solo visual),
  franja startsAt/endsAt parejas HH:mm local si realmente se define horario; franja
  sin horas sigue válida. Intervalo igual no es franja de 24h; B5 define proyección
  nocturna si fin anterior al inicio. Ambiente sin resource válido cuando explícito.
- Policy del acceso (default inherit/allow/deny/unknown) o plataforma (default
  allow/deny/unknown), rules opcionales; match: resourceId, environmentId uno o ambos,
  ID o null, omitido comodín. effect allow/deny. Reglas exactas repetidas inválidas.
  Inventario de entorno omitido vs [] vs IDs, default unknown vs deny vs allow,
  prioridad de excepción y restricciones duras en DOMAIN_MODEL. Nunca una lista
  materializada de equipos en cada acceso para representar la regla general.

### Actividad y ejecución

- Campos requeridos id,title,priority,availability,parts,accesses,executions,sessions.
  Priority uno de cuatro valores ordenados critical > high > normal > low, sin depender
  de texto traducido. availability unrestricted/blocked/unknown; availableFrom día
  opcional, dependencias (`dependencyIds`) lista sin duplicados/auto-ciclos,
  repeatPreference repeat/later/stop/ask (ausente ask). archived/favorite/private
  ausentes = false; kind, cover, notes, tags opcionales. Part id/title y kind opcional
  (tipos personalizados posibles); historicalFacts opcional para hechos propios de
  esa parte sin ejecución atribuible; no estado espejo de parte. Access id/availability
  obligatorios, platformId/methodId opcionales, label/edition/notes/retired/policy.
  Acceso sin plataforma/método válido; viene de usuario, no inventar propiedad.
- Scope execution `{"kind":"activity"}` o `{"kind":"part","partId":"..."}`;
  state planned/active/paused/closed, context {} si desconocido, previousContexts []
  estructura requerida. `label` opcional para identificar un intento/ordinal anterior
  conocido sin utilizarlo como identidad o contador. planned no tiene snapshot,
  startedOn, contextSince, previousContexts usados, result ni closedOn; si active/paused
  requiere snapshot, no result/closedOn; closed requiere snapshot/result. startedOn,
  contextSince y closedOn días reales pueden faltar si no se conocen. No fabricar
  fecha de hoy al importar o registrar pasado. `result.outcome` finished/completed/
  abandoned y `result.credit` activity/part/none; abandoned solo none, credit part
  solo part scope. Los estados de pantalla son derivados. PreviousContexts resguarda
  segmentos anteriores, con context, snapshot y startedOn/endedOn si se conocen.
- Context: omitido = no registrado, null = no aplica explícito, ID = elegido.
  En contraste, FK de catálogo (platformId/methodId) omisión = no vinculado;
  falta de dato no crea catálogo. Snapshot actual usado/congelado/segmentos/sesión:
  activityTitle, partTitle si conocido, accessLabel, platformName, accessMethodName,
  resourceName, environmentName, slotNames (pairs slotId/label) opcionales si conocidos.
  Contexto histórico admite IDs ya no resolubles (cerradas/segmentos/sesiones);
  referencias actuales/planned y configuración necesitan objetivo existente y tipo
  correcto. ID histórico que coincide con otro tipo/propietario es inválido, no reciclable.
  Si se desconoce nombre histórico, mostrar desconocido; no inferir a partir de un
  sucesor. Snapshot es la fuente descriptiva de lo ocurrido, no consulta de catálogo actual.
- Agenda: recurrences [{weekday ISO 1=Lunes..7=Domingo, slotId}], exceptions
  [{on,slotId,action add/skip, estimate?, notes?}], estimate {minMinutes,maxMinutes}
  enteros positivos min<=max, notBefore opcional; parejas únicas. Skip no tiene
  estimate. Cerrada conserva agenda pasada, franjas históricas en snapshot si conocidas;
  no genera eventos futuros. Planificada sin agenda es válida, pausada no se proyecta.
- Sesiones: id, executionId opcional y del mismo dueño (no planned), on día opcional,
  minutes entero positivo si conocido, notes, context/snapshot juntos si se registran.
  Al menos fecha, duración o nota significativa; no una sesión vacía. Fecha conocida
  dentro de límites conocidos de ejecución vinculada. Un registro de sesión no la
  convierte en terminación. Tiempo ausente no suma ni equivale a cero.
- Progress: checkpoint no vacío, measure {unit,current? no negativo,target? positivo};
  al menos un valor actual/objetivo, no imponer current<=target (superar objetivo válido).
  Medida puede estar en ejecución o actividad (agregado/no atribuido, no espejo).
  HistoricalFacts: untrackedCompletions entero no negativo (ausente=0), lastUseOn día
  no atribuible si conocido, notes; terminaciones calculadas por credit según dominio.
- Goals/checklist id/title/done; customFields id/label/type/value: texto, number,
  boolean, date, select con options distintas y valor incluido. No usar texto para
  números/booleanos arbitrariamente; conservar dato ambiguo como texto explícito.
  Se mantienen hechos aunque B2 difiera su UI avanzada.

### Planificación y preferencias

- queueEntry activityId/intention (clave `intent`), pinned true opcional, assignment
  mode auto/fixed y context opcional; fixed exige ID concreto en al menos un eje y
  no se resuelve con null/null como único criterio. Puede referir a catálogo retirado
  o combinación no confirmada para permitir **reparar intención**; no es una
  recomendación elegible. No guardar score, pinnedPosition, state, preferredDevice
  de texto ni ordinal duplicado. preferredSlotId, deferredUntil (fecha futura elegida)
  y notes opcionales. Salida manual de listado compacta, no cambia ejecuciones.
- Perfil y capabilities explícitos; vocabulary/priorityDisplay traducen términos sin
  afectar dominio. No guardar etiquetas funcionales como IDs. hidePrivateByDefault.
  appearance tema, colores semánticos hex RGB, temas guardados (ID), contraste,
  escala fuente 0.75–2, density comfortable/compact, motion system/reduced.
  Valores recomendados de B2 pueden ajustar diseño; tokens son semánticos, no
  copias de estilos de vista. Validación de contraste/accesibilidad en B2–B3.
- planning settings: slotProfiles (ID/nombre/slotIds, preferido opcional para
  configurar), weekStartsOn ISO 1/7, tamaño de ventana y cantidad sugerida/deferPosition,
  autoSuggestNext, notas de reglas no ejecutables, weights relativos 0..3
  (activityPriority/manualOrder/resourceRecency/resourcePriority/resourceBusy/diversity).
  B5 decide fórmula; no interpretar un peso nuevo como mismo score de 4.0.6.
- savedViews (ID/nombre/ámbito/filtros/sort) = búsqueda reutilizable, nunca duplica
  actividades. Filtros referencian catálogo, se reparan al fusionar/retirar/eliminar;
  cambiar orden de revisión no cambia queue. Presets estructurados: access (valores
  de alta sin ID de licencia), activity (partes sin IDs, referencias a presets de
  acceso), agenda (plantilla de recurrencia, duración; no materializar instancia
  ni ejecutar sesiones). Al aplicar plantilla se generan nuevos IDs, sin copiar
  ejecución ni historia. Q07 decide presentación antes del corte; modelo permite
  preservar datos conocidos sin transportar toda preferencia vieja.
- periodGoals (ID, periodo YYYY o YYYY-MM, metric minutes/sessions/completed,
  target positivo, una meta por periodo/métrica); dashboardModules y showTooltips
  preferencias visuales opcionales. Prioridades personalizadas editan etiqueta,
  descripción y color de cuatro niveles, nunca mutan orden por texto.
- events son narrativa opcional id/kind/description, at timestamp si conocido y
  referencias históricas opcionales; hechos de terminar/uso no se calculan de textos.
  Información privada de acciones se oculta o excluye según actividad y alcance; si no
  puede atribuírsele actividad, excluir del subconjunto por defecto, no confiar en texto.

## 3. Ausencia, fechas y serialización

- Omisión de opcional: no registrado o default indicado; no usar null genérico para
  campos vacíos. Null se reserva a ejes de contexto o match de reglas, donde diferencia
  «no aplica» de desconocido. Arrays de relaciones opcionales vacíos indican lista
  explícita (caso resource.environmentIds [] = sin entorno aparte).
- Día civil `YYYY-MM-DD` (fecha ISO válida, sin UTC shift) para fechas de actividad,
  ejecución, sesión, calendario. Timestamps ISO 8601 con offset para metadata/eventos;
  comparación por instante, zona local al presentar. No inferir horas/fecha al importar.
  Comparar fechas conocidas de un hecho; historial con fechas ausentes es válido.
- Orden de arrays significativo: queue manual, parts ordenados, executions orden
  estable de alta/registro (no cronología inventada), previousContexts orden real
  reportado. Catálogos, tags y sets de IDs conservan orden de export; no reordenar
  silenciosamente, deduplicar únicamente ante decisión/comando válido.
- No incluir storage revision/cache, drafts, selección de filas, rutas/modal abierto,
  página activa, filtros actuales efímeros, ranking, cache de portadas, service worker
  ni una segunda copia de datos en export. Preferencias que la persona guardó
  intencionalmente (theme, savedView, overrides de nombres, perfil, configuración)
  sí son portables. B3 decide envelope local y estrategia de concurrencia.
- Importación rechaza documento no conforme o otra versión; no drops silenciosos.
  Primero parse (rechazar claves JSON duplicadas antes de normalizar), schema, integridad
  y preview de aplicación; no persistir parcialmente ni sobreescribir backup válido.
  Serializar JSON normalizado, referencia única, no NaN/Infinity/fecha no válida.
  El round-trip compara documento estructuralmente, sin inventar nuevos IDs, fechas,
  valores desconocidos o contadores. No se requiere checksum dentro de JSON (validación
  e integridad semántica son necesarias aunque hash coincida); B6 calcula hashes de
  copias fuera del documento y B3 puede proteger storage con revisión y checksum externo.
- Las exportaciones parciales son extensión F61: si entra al corte, sobre formato
  nuevo con selección de cierre referencial explícita y manifest de alcance, nunca
  copia de todos los demás datos implícita; formato de transporte parcial aún no
  congelado, decidir B3/6 tras Q07. Espacio/bundle completos sí especificados ahora.

## 4. Comprobar contrato de diseño

- [Schema](contract/space-v6.schema.json) contiene definiciones cerradas y condiciones
  por estado/resultado/asignación. No pretende verificar referencias semánticas solo
  con JSON Schema.
- [Ejemplos sintéticos](contract/examples/): espacio vacío, genérico, juego con dos
  máquinas y dos OS, lectura, aprendizaje, proyectos y personalizado; antes/después
  de fusionar mismo equipo, retirar/transferir futuro a otro, paquete multi-espacio.
  Ninguno procede de datos privados.
- `python docs/transformation/contract/verify_contract.py` (Python 3 + jsonschema)
  valida Draft2020-12 con FormatChecker, selecciona invariantes I01–I13, prueba
  contraejemplos, pequeñas reglas de compatibilidad y preservación antes/después.
  Es una **verificación de especificación**: no es app, migrador, ni validador
  de producción. La futura implementación debe cubrir todas las invariantes de
  COMMANDS, comportamiento de comandos, colisiones agenda, ranking y errores de storage.
- [CONVERSION_MAP.md](CONVERSION_MAP.md) indica correspondencia conceptual del formato
  anterior con v6, sin procesar/convertir el último respaldo todavía.
