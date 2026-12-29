# B2 · Arquitectura de información y flujos

**Dirección de diseño adoptada**, no aprobación física. Lectura junto con
[DOMAIN_MODEL.md](DOMAIN_MODEL.md), [COMMANDS.md](COMMANDS.md) y [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
Los IDs UX son casos de interacción para B3–B6. La aplicación habla de intenciones
del usuario, no de los nombres de tablas. Ejemplos de gaming son sintéticos.

## 1. Navegación y responsabilidad

| Destino         | Trabajo principal                             | Acciones y estados                                                                                                                                                                      |
| --------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inicio          | Continuar, elegir qué sigue                   | Una ejecución en curso por card; continuar/pausar, siguiente con razón y prioridad; acción Agregar. Si no hay nada, captura mínima. Avisos solo accionables                             |
| Lista           | Decidir qué quiero hacer a continuación       | Manual/sugerida, revisión, contexto futuro, mover/fijar, filtros y selección. Oculta si planning no está habilitado; acceder a ajustes para habilitar                                   |
| Biblioteca      | Encontrar, crear y consultar lo que tengo     | Grid/lista, búsqueda/filtros, creación, detalle único. Acciones masivas bajo Seleccionar. No ordena cola                                                                                |
| Plan / En curso | Administrar ejecuciones abiertas/planificadas | Plan cuando planning habilitado; En curso en perfil sin planificación. Agenda sólo si habilitada y hay intención de usarla. Acceso al historial y a una ejecución desde cualquier vista |
| Más             | Administrar aplicación y espacio              | Catálogos habilitados y relacionados, Historial, Espacios, Preferencias, Datos/recuperación, Acerca de/actualizar. Misma ruta de catálogo desde contexto o Más                          |

Móvil: marca compacta + selector de espacio en cabecera; nav inferior 4–5 destinos
según capacidad, sin hamburguesa que duplique Más. Desktop: rail/sidebar con mismos
destinos y etiquetas; topbar común. No mostrar versión junto a cada vista. En una
subruta mostrar back y título; Back vuelve exactamente a origen, filtros y posición
de scroll conservados (estado efímero). Atajos Ctrl+K búsqueda global, Alt+N alta.
La búsqueda global busca actividad y permite abrir detalle; la local consulta vista,
sólo las selecciones guardadas son portables. Filtros muestran cantidad y limpiar;
un filtro sin resultados no se confunde con espacio vacío. Más no es un cajón de
controles repetidos: cada entidad tiene un editor único.

### Perfil y lenguaje

| Perfil        | Nombre de unidad | Ejecución        | UI de inicio / núcleo                | Opcionales visibles inicialmente                                 |
| ------------- | ---------------- | ---------------- | ------------------------------------ | ---------------------------------------------------------------- |
| Genérico      | Actividad        | Realización      | Biblioteca, Inicio, En curso, Más    | Ninguna                                                          |
| Gaming        | Juego            | Partida          | Inicio, Lista, Biblioteca, Plan, Más | Partes (campaña/DLC), accesos, dispositivos, entornos y progreso |
| Lectura       | Libro            | Lectura          | Biblioteca, Inicio, Lista, Plan, Más | Accesos/ediciones y páginas/progreso                             |
| Aprendizaje   | Curso/tema       | Estudio          | Biblioteca, Inicio, En curso, Más    | Módulos, metas, progreso, sesiones                               |
| Proyectos     | Proyecto         | Ejecución        | Biblioteca, Inicio, Lista, Plan, Más | Entregables, metas y progreso                                    |
| Personalizado | Etiqueta elegida | Etiqueta elegida | Núcleo igual                         | Selector explícito de capacidades; sin obligación                |

Presets de B1 son sugerencias, editable con vista de capacidades. Ocultar capacidad
con datos muestra cantidad y acceso a ellos; habilitar de nuevo no transforma nada.
No esconder bloqueos/estado/historia porque el usuario cambió vocabulario.
Todas las rutas se pueden alcanzar por teclado y lector de pantalla.

## 2. Flujo de captura y relaciones

### UX-01 Crear espacio desde cero (AC-01–03,23)

Selector espacio → Administrar espacios → Nuevo → nombre + perfil (genérico por
defecto). Configuración recomendada aparece como lista corta; «Personalizar» revela
capabilities. Crear inmediatamente espacio vacío y abrir Biblioteca. Opcional
«Reutilizar catálogos» con espacio origen, selección y preview; sin contenido/partidas
por defecto. Cancelar no crea nada. Demo es otro espacio identificado, nunca sustituye
el activo. Cambiar espacio recuerda ruta local por espacio; borrador requiere decisión.

### UX-02 Alta mínima (AC-01,04–05,16)

Biblioteca/Inicio, acción principal «+ Juego» / «+ Libro» / «+ Actividad». Un campo
Nombre requerido, opciones secundarias plegadas (nota, tipo, portada, prioridad).
Botón Crear envía; vacío muestra «Escribe un nombre para continuar» junto al campo,
sin deshabilitado silencioso. Éxito abre detalle y anuncia qué se creó. No obliga a
meter en Lista, agregar acceso o campaña. En el detalle se ofrecen una acción de
ejecución y opcional «Agregar a la lista». Si falla almacenamiento: conservar lo
escrito y ofrecer reintento, liberar espacio o exportar, nunca cerrar por falso éxito.

### UX-03 Un detalle de actividad, alta contextual (AC-04–05,10–11)

Título y portada, estados derivados y prioridad, acción principal «Empezar partida»
o «Continuar» cuando hay ejecución abierta; secondary «Agregar a Lista», menú
Editar/registrar pasado/archivar/duplicar/privacidad/dependencias. Secciones visibles,
no un editor gigante: **Accesos**, **Partes**, **Partidas/Historial** (sólo módulos
habilitados o con datos). Un acceso representa cómo consigo el juego (Steam,
suscripción, préstamo…), no dónde juego. «+ Acceso» abre editor corto: plataforma
opcional, método/edición/notas, disponibilidad. Combo buscable + «Crear plataforma»
al final; conserva búsqueda/nombre en draft anidado y lo confirma junto al padre.
Crear nuevo acceso no pregunta equipos por defecto. Cambiar compatibilidad es
«Excepción para este acceso» bajo Opciones; muestra procedencia, estado y alcance.
Al cancelar editor padre también descarta el catálogo en borrador.
«+ Parte» nombre, tipo opcional; campaña/DLC sólo si real. No parte obligatoria.
En «Partidas» lista abiertas, planeadas, históricas por ámbito y resultados; al
abrir una, mismo detalle de ejecución que Plan. Si hay 2 accesos, menú de contexto
en ejecución los presenta con plataforma/edición diferenciadas.

### UX-04 Empezar/planificar (AC-06,10,11,16,29)

Empezar desde detalle o Plan. Ámbito por defecto actividad completa; si partes
existentes, selector (campaña/DLC etc.). Si no se desea registrar contexto, «Sin
contexto registrado» es elección explícita; no obliga a tener licencia/dispositivo.
Para contexto conocido: Acceso → equipo físico → entorno disponible de ese equipo.
La lista muestra compatibles confirmados, incompatibles con motivo y desconocidos
reparables, sin hacerlos desaparecer. En entorno separado no hay segundo equipo.
Selección nula explícita «No aplica» diferente de «No registrado». Regla heredada
visible («Steam · permitido en Windows») y excepción denegada/unknown con acción
«Revisar compatibilidad» que abre regla contextual o elección alternativa; no guardar
incompatible en inicio. Botón siempre explica qué falta; al pulsar lleva a campo
y anuncia error. Planificar permite pendiente de revisión visible y sin horario.
Si se habilita agenda, escoger franjas/días, intervalo y excepciones, mostrar
conflicto, resolver o planificar sin agenda. No reconstruye calendario al navegar.

### UX-05 Continuidad, corrección y pasado (AC-07–09,16)

En una partida: continuar/pausar, progreso/nota, sesión real opcional, «Cambiar
contexto» y «Corregir datos». Cambio real de entorno/acceso conserva segmento; si
cambia acceso, elegir «Es la misma partida (conservé progreso)» o «Nueva partida»,
sin suponer cross-save; corrección explícita no crea segmento ni uso. Retirar
recurso de una abierta da aviso y pide elegir nuevo contexto antes de continuar.
Cerrar: Terminado / Completado / Abandonado; mostrar qué acredita (actividad
completa, parte o sin crédito) con opciones válidas; fecha real opcional en
registro pasado, hoy por defecto sólo si acción actual. Futuro independiente:
«Repetir más adelante», «Quitar de Lista», «Mantener» cuando corresponda. Registro
histórico no pide compatibilidad actual ni agenda, conserva ausencias.
Historial muestra equipo/entorno y resultado capturados, no nombre reescrito del
recurso sustituto. Nunca añadir una sesión por una franja planificada.

## 3. Lista y rotación

### UX-06 Vista normal, revisión y asignación (AC-17–19)

Lista Manual en orden persistente, sugerida en pestaña distinta con explicación
de factores y compatibilidad; no aplicar ranking por visitar. Card normal: título,
posición (botón Orden), estado/intención esencial, contexto futuro en una línea
de texto si consta y prioridad editable; el pin aparece como pequeña chincheta
dentro del botón Orden (nombre accesible «Posición 6, fijada»). La hoja Orden tiene
posición exacta, subir/bajar, Fijar posición con explicación de compactación;
deshabilitar motivo a pie cuando no puede mover. No usar pin como badge muerto.
Hoja de Asignación, desde línea de contexto o menú: Automático (preferencia
opcional) / Fijo (al menos eje concreto); escoger equipo, entorno, acceso cuando
aplica. Etiqueta actual: «Automático», «Preferencia: portátil», «Fijo: equipo · entorno»,
o pendiente con motivo. La prioridad cambia el juego, no la prioridad del equipo
ni el orden; cambia también Inicio/Biblioteca/Plan. Confirmación inline/Deshacer.

**Revisar lista** es un modo dedicado, no otra tabla persistida: selector de criterio
«Todo / sin asignar / equipo / prioridad / búsqueda», orden de revisión (título,
prioridad, contexto, posición) independiente de orden manual, filas densas y
controles de prioridad/asignación a la vista. Selección mediante checkbox visible
44 px; «Seleccionar todos los N resultados» abarca todas las páginas, no solo
viewport. Barra de acciones con alcance: editar prioridad, asignar contexto, mover
(únicamente en orden manual). Mostrar exclusiones e incompatibles, no modificar
nada hasta confirmar preview en lote; pin no impide editar prioridad/asignación.
Al salir no cambia orden manual. Filtros se retienen localmente. Modo sugerido
explica prioridad/deuda/último uso/alternativas, no muestra porcentaje falso; B5
determina fórmula y pruebas. Un recurso de prioridad baja sigue siendo elegible.

### UX-07 Gestión de dispositivos y relaciones (AC-10–15,19)

Más → Catálogos → Dispositivos / Plataformas / Entornos / Métodos (según capacidades).
Dispositivo = unidad física; nombre, tipo, entornos instalados (Windows y Bazzite
como dos chips no interactivos en resumen), prioridad de uso editable desde card,
estado activo/retirado y último uso conocido o «Sin dato». Editar entornos en
detalle, con crear nuevo entorno contextual; no duplicar equipo. Plataforma
configura política por defecto (desconocida/permitir/denegar) y reglas por equipo o
entorno; una lista de excepciones con condición y efecto. Acceso hereda y permite
excepción propia. Vista previa de qué opciones futuras cambian; no historial.

Detalle de recurso → «Administrar relaciones» ofrece cuatro verbos diferenciados:

| Elección             | Paso de decisión                                                  | Preview y resultado                                                                                                                                                                        |
| -------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fusionar duplicados  | Elegir destino y confirmar que son **el mismo equipo físico**     | Afectados por reglas, intención, abiertos, hechos históricos, filtros/presets; resolver conflicto de entorno/prioridad/política. Unificar IDs de identidad, conservar etiquetas históricas |
| Reasignar uso futuro | Elegir otro equipo y alcance (cola, planes/abiertas con decisión) | Compatibles ahora, no compatibles, desconocidos; seleccionar tratamiento. Cambia futuro confirmado, no hecho histórico; origen puede quedar activo                                         |
| Retirar              | Confirmar que ya no está disponible                               | Deja de sugerirse, futuras asignaciones pendientes, abiertos con reparación; conserva historial, restaurable                                                                               |
| Eliminar             | Resolver refs vivas, revisar consecuencias, backup                | Sin bloquear por historial solo. Eliminar confirmado no borra uso pasado ni hace transferencia ficticia; si refs vivas, ofrecer reparar/fusionar/retirar                                   |

En cada preview mostrar recuento de relaciones **únicas** y proyecciones por separado,
destino, conflictos y acciones. No repetir «85 referencias activas» como prohibición;
nunca requiere edición de cada juego. Revisar y confirmar nueva revisión al cambiar
datos. Deshacer/restaurar según alcance explicado, no prometer undo ilimitado.
Una fusión de mismo equipo no se ofrece por similitud del nombre como decisión
automática; B6 consulta identidad/OS real a Alberto.

## 4. Estados comunes (AC-16,20–25,28)

| Situación                    | Presentación / acción                                                                     | Garantía                                      |
| ---------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------- |
| Empty real                   | Una acción principal contextual (Crear, Agregar a Lista) y descripción breve si necesaria | No precrear catálogos de ejemplo              |
| Sin resultados               | Número 0, filtros activos, Limpiar                                                        | No crear otro elemento por accidente          |
| Draft inválido               | Texto por campo, summary en footer, foco al primero, botón Guardar accionable             | No deshabilitar sin razón, no perder cambios  |
| Guardando / importando       | Acción con spinner y estado anunciado, impedir doble envío, cancelar sólo si abortable    | No cerrar antes de escritura                  |
| Error de storage / conflicto | Error persistente en editor y recuperación                                                | Draft íntegro, estado previo intacto          |
| Éxito                        | Mensaje contextual + Deshacer si aplicable, cambio visible                                | No duplicar toasts por render                 |
| Acción irreversible          | Confirmación específica al impacto, destino/alcance y backup si necesario                 | No depender de color ni una pregunta genérica |
| Carga de portada             | Marco estable, placeholder y fallback, imagen decorativa si título visible                | No saltos ni bloquear                         |
| Offline / actualización      | Estado de operación real; versión, Buscar actualización en Acerca de                      | PWA B3, sin afirmar red por leer estado local |

Navegación en editor: full-screen con header y footer persistentes en móvil, dialog
centrado en escritorio, sheets para una decisión corta. Escape/Back vuelve nivel
anterior; borrador sucio confirma salir. Altas anidadas se guardan en draft hasta
confirmar padre. No más de dos niveles visibles; tras elegir cerrar sheet y regresar.
La UI muestra error sin depender de tooltip y restablece foco al origen.

## 5. Extensiones Q07 (propuesta de alcance para B3–B6)

Conservar datos cuando existan; elección de alcance de UI no autoriza pérdida. La
siguiente priorización es decisión de diseño, revisable antes de B6, no uso confirmado.

| ID  | Presentación / disposición                                                                                                                                               | Bloque                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- |
| F02 | Inicio con módulos pertinentes por capacidad y cantidad configurable en Preferencias; evitar editor de dashboard complejo                                                | B5                        |
| F15 | Guardar/reutilizar valores de alta desde acceso/actividad; crear/editar/quitar presets en Configuración                                                                  | B4                        |
| F16 | Guardar filtros como vista nombrada desde barra de filtros; reutilizar motor sin otra biblioteca                                                                         | B4                        |
| F17 | Checklist y campos tipados como sección optativa del detalle                                                                                                             | B4                        |
| F36 | Registro manual de sesión y edición; temporizador en foreground como extensión posterior si útil                                                                         | B4; temporizador diferido |
| F37 | Resumen de uso real por periodo/recurso y filtros; CSV/gráficas avanzadas diferibles                                                                                     | B5                        |
| F38 | Meta por periodo, métrica y objetivo, visible solo si habilitada                                                                                                         | B5                        |
| F46 | Pesos de rotación con explicación y valores iniciales, simulador avanzado diferido                                                                                       | B5                        |
| F49 | Agenda con carga estimada si existe; ICS sin fechas/horas inventadas, diferible                                                                                          | B5                        |
| F50 | Preferencia de cantidad/aplazamiento; guardar plantilla de agenda opcional; no motor de reglas de texto libre                                                            | B5                        |
| F56 | Temas integrados, contraste/escala y editor de tema; CRUD/importación de tema avanzado diferible                                                                         | B3                        |
| F61 | Respaldo íntegro obligatorio, vista de selección/export/import parcial con preview si entra al corte; no prometer parcial antes de su validador y cierre de dependencias | B3/B6                     |

B6: Alberto confirmó diferir únicamente las extensiones avanzadas concretas
registradas en [B6_CONVERSION.md](B6_CONVERSION.md). Las equivalencias y la implementación básica quedaron conciliadas técnicamente en
[B6_RECONCILIATION.md](B6_RECONCILIATION.md); gate integral y físico B6.04.
Mostrar preferencias preservadas y capacidad de rehabilitación, sin controles inertes.
B2 no crea runtime ni migra archivos. La demostración interactiva ilustra UX-01–07;
no es un importador, simulador de ranking ni una app persistente.
