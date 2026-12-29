# B5 · Lista, rotación y agenda

Checkpoint base: 78928ed (B4 cerrado). Runtime 5.0.0-alpha.5, contrato v6.
No migración, despliegue ni cambios a main. Todo fixture es sintético.

## B5.01–02: intención editable

- Lista opcional por capacidad, ingreso desde detalle/biblioteca/selección/Lista;
  una entrada por actividad, independiente de ejecución y prioridad.
- Manual conserva orden de array. Revisar ordena una proyección por título,
  prioridad, contexto o posición, busca y filtra intención/recurso/asignación;
  36 por página y selección de todos los resultados del filtro.
- Pin protege posición absoluta en movimientos. Posición final exacta en
  puestos libres; lote mantiene orden relativo de las entradas móviles, salta
  las fijas y bloquea si no cabe. Quitar compacta; requiere confirmar si afecta
  posiciones fijas. No se duplican índices en JSON. Prioridad compartida
  en Biblioteca, Lista, Próximos y Plan.
- Asignación fija restringe ejes concretos del contexto. Automática orienta,
  sin cambiar las relaciones ni inventar una partida. Preview individual o
  de selección, sin cruzar accesos de actividades distintas; en lote quedan
  excluidas incompatibles, en individual puede conservarse bloqueo explícito.
  La prioridad física es la de catálogos B4, no modifica la actividad.
- Intención futura y fecha se editan explícitamente; cierre con crédito de
  actividad pregunta disposición (mantener, repetir, dejar, quitar), nunca
  modifica otra partida o historial ni mueve orden de forma automática.
  El cierre de parte/corrección histórica no cambia intención.

## B5.03 · Q10: recomendación

Motor puro en `domain/planning.ts`. Fecha local inyectable; no persiste ranking,
score o deuda, ni modifica orden, pin, asignación o crea ejecución. Solo intención
next/repeat, disponible, dependencias completas, no aplazada, sin recorrido
abierto (continuar es un flujo separado), no archivada ni privada oculta.
Cada combinación pasa compatibilidad por acceso/recurso/entorno y política
heredada; retirada/denegada/desconocida no se sugiere. No sustituye asignación fija
incompatible, se explica bloqueo. Accesos retirados no se reinterpretan como
ausencia. Sin capacidad/selección de recursos y sin asociación no se inventa
equipo. El acceso disponible con entorno no definido requiere resolverlo.

| Factor                 | Peso inicial | Normalización                                                                                       |
| ---------------------- | -----------: | --------------------------------------------------------------------------------------------------- |
| Prioridad actividad    |          2.0 | critical 1; high .75; normal .5; low .15                                                            |
| Posición manual        |          0.8 | 1 − índice / longitud                                                                               |
| Deuda de recurso       |          1.6 | días desde último hecho conocido / 30, tope 1; sin registro fechado = 1, no afirma que nunca se usó |
| Prioridad recurso      |          1.4 | misma escala ordinal, independiente                                                                 |
| Ocupación              |         −0.7 | min(activos, 3) / 3                                                                                 |
| Diversidad             |         −0.8 | cada propuesta previa del mismo recurso físico                                                      |
| Preferencia automática |        +0.35 | coincidencia de ejes explícitos; no filtra                                                          |

Los seis pesos principales se editan 0–3 por espacio. Sin recurso no participa
deuda, prioridad, ocupación ni diversidad físicas. Uso deriva fecha de segmentos,
contexto actual y sesiones con contexto registrado; inicio/cierre de recorrido
usado, sin fechas inventadas ni agenda. Entornos del mismo recurso comparten
deuda. La privacidad de presentación también excluye hechos privados ocultos
del cálculo (la vista explícita puede incluirlos). Priorización baja reduce
score, no bloquea; retiro bloquea. Se selecciona la mejor combinación por actividad
en rondas, descontando repetición física ya elegida; empate por posición estable,
luego clave de contexto. Cantidad inicial 5 configurable. Razones, contexto y
último uso en sugerencias; el usuario confirma alcance/contexto en editor
canónico. No porcentaje ni promesa de algoritmo óptimo para todos los gustos.
Simulación avanzada diferida; los pesos editables son calibración inicial.

## B5.04–05: Plan y presentación

- Plan abierto/historial con prioridad compartida. Agenda opcional por ejecución,
  sin tabla de misiones espejo. Catálogo de franjas B4; perfiles de franjas y
  plantilla de agenda opcionales. Recurrencias ISO por día/franja, fecha
  notBefore y excepciones add/skip; duración estimada min/max separada del hecho.
- Conflicto por par día/franja, incluidas excepciones; recurrencia semanal
  compartida colisiona eventualmente tras excepciones finitas. Distintas franjas
  se permiten aun el mismo día (no inferir traslape por nombres/horas). Vista
  previa obliga elegir otra franja, quitar horario propio o confirmar retirar
  agenda completa de los otros planes identificados, sin borrar sus ejecuciones.
  Pausada no proyecta y al reanudar revalida; cerrada conserva datos históricos.
  Navegar por fechas no altera plan. Sin horas conocidas no se generan horas.
- Inicio: continuar, planificados, próximos, hoy, métricas y rotación física;
  cantidad y pesos editables, módulos, meses de minutos realmente registrados,
  metas mensuales/anuales por hechos con fecha; no cuentan estimaciones.
  Eventos existentes si visibles y con privacidad respetada. Estado de actividad
  y prioridad nunca se almacenan en la tarjeta.
- Pendiente B4: feedback neutro («Nuevo registro en ‹colección›», «Datos
  actualizados», «Registro guardado»), encabezado «Crear [ejecución]» sin forzar
  género, términos misión/intenciones secundarias/repetición configurables y
  filtros/colección etiquetados. Mantiene vocabulario canónico en explicaciones
  de modelo; no infiere género de términos arbitrarios. Relación/registro y
  mensajes de ayuda neutros.

## Evidencia y alcance restante

- Suite local 106/106 pruebas en 6 archivos, arquitectura 35 módulos, esquema
  generado, lint, build/PWA. 21 casos B5: orden/pin, 85 asignaciones, fecha,
  disposición explícita, ranking sin mutación, rotación física, privacidad,
  1.000 actividades, agenda/conflicto/pausa y metas. Bundle supera aviso Vite
  500 kB (aprox. 517 kB sin comprimir, 147 kB gzip); revisar si amerita partir
  bundle en B6, no modificar runtime anterior.
- Gate Chromium B5 añadido a regresión B2/B3/B4: 384 y 1280 px, selección de
  84 de 85 (privada excluida), preview 83 compatibles, pin, movimiento, prioridad,
  sugerencia confirmable, dos franjas, conflicto con feedback, export.
  CI 52404418314 aprobado sobre 4a403e4, artefacto 18095167601 (12 capturas revisadas). Se detectaron feedback de conflicto fuera de la primera pantalla y etiqueta larga en nav. Se refina la jerarquía, truncado accesible, botones de agenda y transición de segmentos. Segundo CI 52405290645: B5 384/1280 aprobado, 12 capturas; regresión B4 falló por selector ambiguo de Actividad al añadir aria-label a nav. Se especifica rol textbox en prueba B4 y se añade acceso directo al conflicto desde el área de guardado. Gate final [52405938333](https://github.com/Badfriend20/backlog_quest/actions/runs/52405938333) aprobado sobre `dc2c420d177d3310116327f5ef48a64ea0e18355`, artefacto 18096522462, revisión visual de las 12 capturas B5 finales. Se cierra B5.01–06 técnicamente.
- B6: revisión de alcance final de extensiones (CRUD completo de plantillas,
  perfiles y temas, exportación parcial, vistas avanzadas de cola/historial,
  simulación y CSV/ICS, ajustes importados sin UI como weekStartsOn/deferPosition
  y reglas textuales); no se recrean contratos viejos. Validación física,
  conversión puntual y publicación acordada. No consultar datos privados aquí.
