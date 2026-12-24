# Auditoría de autonomía de creación y relaciones

**23-12-2026 · referencia `5cb28d729c5f2cd4be07288766e8f42798b1669b` en main**

## Nota de revisión del 24-12-2026

Alberto aclaró que no se necesita compatibilidad retroactiva: es el único usuario y hay un
único agente desarrollador. Los hallazgos y las pruebas de esta auditoría permanecen válidos;
ya no se considera el formato 2 ni las entidades actuales una restricción para corregirlos.
La [ADR 0004](adr/0004-evolucion-sin-compatibilidad-retroactiva.md) establece esta política.
En particular, la divergencia misión/partida invita a eliminar duplicaciones estructurales,
no necesariamente a añadir más sincronización. La hoja de ruta revisada incorpora una fase
de simplificación del modelo antes de los formularios.

## Resumen ejecutivo

La estética y la estructura modular son un activo; el problema principal es de experiencia
funcional y del modelo mental. La interfaz funciona mejor si el usuario ya tiene un respaldo
poblado y entiende los catálogos. En un espacio vacío, le exige conocer la secuencia interna de
entidades para completar una tarea. Un formulario puede guardar una entidad que no permite
completar la tarea siguiente y esa pantalla no ofrece resolver el requisito.

La solución no es rediseñar globalmente la estética ni pedir al usuario que aprenda el esquema
de datos: es reconsiderar el modelo cuando aporte claridad y convertir creación y mantenimiento en acciones guiadas por intención, hacer explícitos los
requisitos, recuperar el contexto del que se vino y corregir la coherencia de relaciones.
El [modelo actual](CREATION_AND_RELATIONS.md) está separado del [plan propuesto](CREATION_UX_ROADMAP.md).

### Ámbito y método

- Lectura de documentación vigente, estructura, contratos de datos, controladores de formularios,
  comandos, selectores, almacenamiento, vocabulario y pruebas existentes. No se analizó el respaldo
  real de Alberto ni se accedió a su almacenamiento personal.
- Compilación local y controles automáticos de referencia: instalación con lockfile, 52 archivos
  / 218 tests aprobados, build TypeScript/Vite/PWA correcto y arquitectura válida.
- Dos recorridos independientes en Chromium con datos sintéticos y almacenamiento aislado (móvil
  390×844 con perfil Videojuegos y catálogos vacíos; escritorio 1280×900 con ejemplo ficticio
  de videojuegos de 15 actividades). Se usó el build local de producción; no se cambió Pages.
- Tres probes temporales de dominio, basados en el fixture de tests: reutilización involuntaria,
  divergencia misión/partida y herencia en espacios. Los tres reprodujeron el comportamiento
  descrito. No se agregan como tests de regresión que congelen bugs.
- No fue una prueba de usuarios ajenos al proyecto, ni un examen integral de accesibilidad,
  rendimiento, privacidad, PWA o compatibilidad de dispositivos físicos. Las prioridades son la
  valoración de esta auditoría. No se cambió código de ejecución.

## Puntos encontrados

Prioridad: **P0** integridad/identidad o bloqueo del flujo esencial; **P1** fricción que impide
o dificulta autonomía; **P2** mejora de comprensión o consistencia. Evidencia: **B** recorrido
reproducido en Chromium, **D** probe de dominio ejecutado, **C** código inspeccionado (no se
reprodujo todo el escenario interactivamente).

| ID    | Prioridad | Evidencia | Hallazgo                                                                                                                                                                                         | Consecuencia                                                                                                                |
| ----- | --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| UX-01 | P0        | B/C       | Una copia se guarda sin dispositivos; activar misión exige uno compatible habilitado.                                                                                                            | El usuario encuentra un botón deshabilitado y no puede crear el dispositivo desde allí.                                     |
| UX-02 | P1        | B/C       | Detalle muestra Copias, Contenidos y Partidas como resúmenes sin acción contextual de alta; hay que abrir Editar y hallar la pestaña.                                                            | No se sabe dónde comenzar ni se puede añadir una relación desde su lugar natural.                                           |
| UX-03 | P1        | B/C       | Contenidos queda dentro de una sección de General; Partidas requiere contenido y copia y deshabilita Agregar cuando faltan.                                                                      | El requisito aparece como texto sin ruta de resolución; obliga a abandonar el objetivo.                                     |
| UX-04 | P1        | B/C       | Copias muestra agregado rápido y Configurar aun sin canales ni presets; el modal solo deja seleccionar canales existentes.                                                                       | Callejón sin salida en el primer uso: se presenta una optimización antes de que exista algo que reutilizar.                 |
| UX-05 | P1        | B/D/C     | Nuevo espacio hereda catálogos, dispositivos, perfil y otras preferencias, pero borra presets e historial; no elige qué heredar.                                                                 | Un espacio para lectura nace con lenguaje y valores de videojuegos si se creó desde ese perfil.                             |
| UX-06 | P1        | C         | Guardado distinto según la entidad y existencia del juego: tarjeta hija persiste inmediatamente para juego existente; borrador para nuevo; canal inline siempre persiste.                        | Guardar, cancelar y cerrar no tienen un significado único; pueden permanecer cambios que no se esperan.                     |
| UX-07 | P1        | C         | Administrar contenidos desde MissionEditor cierra ese editor y abre General, sin retorno ni restauración del formulario. No hay acción equivalente de crear copia/dispositivo.                   | Se pierde el contexto de selección, notas y agenda; el usuario necesita comenzar otra vez.                                  |
| UX-08 | P1        | C         | Estado, prioridad y sesión ideal se solicitan en copias, General y/o misión; los IDs internos se muestran como encabezados de relación.                                                          | Exposición del modelo y decisiones avanzadas antes de registrar lo básico.                                                  |
| UX-09 | P0        | D/C       | Activar misión nueva reutiliza la última partida Pendiente/Pausado no finalizada, sin exigir coincidencia de contenido/copia ni decisión explícita.                                              | Puede reclasificar una partida previa hacia otro contenido o copia incluso con progreso separado.                           |
| UX-10 | P0        | D/C       | Editar una partida ligada a misión puede establecer otro contenido/copia/dispositivo mientras el objeto misión conserva sus relaciones.                                                          | Se pueden tener dos versiones de lo que se está jugando; alertas de existencia e integridad no detectan la discrepancia.    |
| UX-11 | P1        | C         | Al editar modalidad se limpian dispositivos de partidas no históricas si dejan de estar habilitados, mientras la misión y preferencia pueden conservar el suyo.                                  | Una relación puede parecer correcta por ID y ser inoperable por compatibilidad.                                             |
| UX-12 | P1        | C         | Numeración manual de partida por máximo+1, automática por completions+1; reuso puede no establecer startedAt si era nulo. Estado/fechas editables sin reconciliar contadores.                    | Numeración duplicada o inicio vacío; difícil saber qué representa una partida y qué cuentan las estadísticas.               |
| UX-13 | P2        | C         | Progreso entre copias es un dato declarativo, no un vínculo operativo de cross-save. Vocabulario cambia nombres pero parte de la UI conserva textos fijos y términos genéricos/gaming mezclados. | Se atribuye a una selección un efecto que no tiene; cambiar de perfil no hace que todos los flujos se hablen en ese idioma. |
| UX-14 | P1        | C         | MissionEditor preselecciona lunes en primera misión y duración 30–60, aunque no se haya elegido conscientemente agenda.                                                                          | Activar seguimiento y programar sesiones se confunden. El horario puede quitarse, pero el usuario debe descubrirlo.         |
| UX-15 | P2        | C         | Plantillas, presets, duplicación, contenidos tipo repetición y partidas nuevas son acciones distintas con nombres próximos.                                                                      | No es evidente si se está reutilizando configuración, registrando otra licencia o empezando otra ejecución.                 |

## Evidencia del recorrido desde cero

Configuración de prueba: perfil Videojuegos, sin títulos, plataformas, dispositivos ni presets.

**Objetivo: registrar un juego y empezar a jugar.**

1. Desde Inicio, + Juego → nombre → Crear. Resultado correcto: un juego, una entrada de Lista,
   contenido principal autogenerado; cero copias y partidas.
2. Biblioteca → abrir título. El detalle ofreció Editar juego y Activar misión, pero no acciones
   de creación en las tres tarjetas de relaciones.
3. Editar → Partidas. Agregar partida estaba deshabilitado por falta de copia. La sección explicó
   el motivo pero no permitió saltar a la creación.
4. Copias → Configurar agregado rápido. Agregar copia estaba deshabilitado: no había plataforma
   para seleccionar. Volver, + Agregar copia → + Crear plataforma → Steam → Agregar.
5. La copia mostró «No hay recursos compatibles disponibles» y permitió Guardar y cerrar.
   Se persistió `deviceIds: []`, plataforma Steam y propiedad Acceso propio.
6. Cancelar/volver al detalle → Activar misión. El formulario mostró Steam · Por confirmar,
   «Sin recursos compatibles» y el botón de activación deshabilitado. No había un botón para
   crear o asignar un dispositivo desde el bloqueo.
7. Salir del formulario → volver a Biblioteca → Más → Dispositivos → + Dispositivo → registrar
   Equipo ficticio → Agregar recurso. Volver a Biblioteca → detalle → Editar → Copias → Editar
   copia → seleccionar Equipo ficticio → guardar → salir → Activar misión.
8. Esta vez se habilitó Activar. El resultado guardado fue una misión activa con contenido,
   copia y dispositivo correctos, una partida creada automáticamente y una regla de agenda.

Conclusión: **no falta funcionalidad CRUD elemental; falta continuidad de la tarea**. El éxito
depende de conocer por anticipado varias pantallas, y el primer guardado no garantiza la
posibilidad de activar el juego. Un usuario que solo quiere catalogar sí debe poder guardar sin
copias o equipos, pero el que quiere empezar debe contar con una resolución inmediata.

**Objetivo: crear un espacio de lectura desde otro de videojuegos.**

1. En un ejemplo ficticio de videojuegos con 15 actividades, 3 recursos y 3 canales,
   Configuración → Espacios independientes → nuevo nombre → Crear y abrir espacio.
2. El espacio nuevo tenía 0 juegos, 0 presets rápidos, 3 recursos, 3 canales y perfil gaming.
   El principal mantuvo sus 15 registros. No hubo selector de propósito durante el alta.
3. Configuración → Vocabulario → Lectura cambió la interfaz a + Libro, Ediciones, Secciones,
   Lecturas. Los catálogos heredados seguían siendo los anteriores. El cambio de perfil no
   convierte los datos en un catálogo de lectura.

No es un problema de traducción del JSON, sino de herencia y falta de configuración inicial por
intención. Un espacio puede quedar vacío de registros, pero no necesariamente vacío de contexto.

## Hallazgos de coherencia: reproducción focalizada

### UX-09 — reanudación implícita

Con el fixture `createBacklogFixture`, agregar al segundo juego una partida Pendiente de la
campaña (fecha de inicio null). Crear otro contenido Bonus y otra copia con
`crossCopyProgress: "separate"`. Activar misión de Bonus con esa segunda copia y un dispositivo
válido, sin agenda.

**Resultado observado:** siguió habiendo una sola partida; el ID anterior fue reutilizado,
se sobrescribieron copyId/contentId, la fecha inicial permaneció null.
Causa: `updateOrCreatePlaythrough` en `backlog/domain/backlog.ts` busca Pendiente/Pausado
sin filtrar contenido o copia. El usuario nunca elige un recorrido en MissionEditor.
No se debe aceptar este resultado como un contrato futuro. El criterio nuevo deberá probar la
conservación de la partida anterior y distinguir iniciar y continuar.

### UX-10 — divergencia invisible

Con el primer juego del mismo fixture (misión y partida activas), agregar un contenido Bonus,
modificar solo `playthrough.contentId` y ejecutar `replaceGame` con el objeto editado.

**Resultado observado:** misión con contenido anterior, partida asociada con Bonus,
`missionLinkState(...).complete === true` e `inspectIntegrity(...) === []`.
Las referencias existen, pero no representan la misma ejecución.

La corrección debe ser explícita y coordinada, tanto si se restringe editar relaciones de una
partida activa a través de la misión como si se admite edición sincronizada. No resolver esto
normalizando destructivamente un respaldo histórico.

### UX-11/12 — riesgos relacionados (lectura de código)

- `useGameCopiesController.updateCopyDevices` actualiza borrador y partidas en curso;
  `replaceGame` sincroniza títulos y preferencia cuando cambia la identidad de copia, pero no
  verifica siempre la compatibilidad del dispositivo preferido o usado por una misión existente.
- `linkMissionRelation` al enlazar una copia puede mantener el dispositivo previo y al enlazar
  una partida puede mantener el contenido de la misión. Son casos adicionales para pruebas.
- `createPlaythroughDraft` usa máximo número de partidas + 1; activación usa completions + 1.
  `GamePlaythroughCard` permite editar número, fechas y estado sin una validación conjunta.
  `GameGeneralPanel` edita los contadores directamente. Definir primero qué significa cada
  cifra; preservar números históricos al reparar.

## Puntos fuertes que deben permanecer

- Distinción conceptual entre actividad, acceso y recorrido: útil para varias licencias,
  dispositivos y ejecuciones del mismo título.
- Catálogos reutilizables, compatibilidad explícita, instantáneas históricas y desacoplamiento
  deliberado antes que borrados en cascada.
- Biblioteca distinta del orden de Lista, agenda opcional, seguimiento local y portabilidad.
- Perfiles de vocabulario, temas, componentes compartidos, vista móvil y edición de relaciones
  ya están implementados; no se requiere una segunda UI paralela.
- Los controles actuales de arquitectura, normalización, privacidad y tests son una base.
  La cobertura técnica existente no es evidencia suficiente de autonomía: ampliar los
  escenarios de arranque sin relaciones ni datos seed del usuario.

## Deuda de documentación encontrada

Ya existían docs de arquitectura, especificación, migración, agregado rápido, estilos,
renovación y pruebas. Faltaba un mapa práctico de dependencias y de rutas de creación
que explique al usuario cuándo crear qué entidad. La documentación anterior de persistencia y
vocabulario describe contratos, no garantiza que las etiquetas o el flujo sean comprensibles.
Los nuevos documentos distinguen el comportamiento actual del plan futuro; no declaran la
implementación de mejoras aún no realizadas.
