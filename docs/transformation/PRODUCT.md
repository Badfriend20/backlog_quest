# Bloque 0 · Definición del producto

## Objetivo

Backlog Quest organiza aquello que una persona desea hacer, repetir o completar; permite
decidir qué sigue, empezar / continuar con un contexto comprensible, distribuir el uso de
sus recursos y recordar lo ocurrido. No es solo un inventario de videojuegos ni un calendario.
Es una aplicación genérica local-first con perfiles de uso. La persona conoce sus actividades,
no el esquema JSON, IDs o vocabulario de desarrollo.

Alberto es el único usuario actual y el agente el único desarrollador. El diseño se valida
contra casos de uso reales, sin pedir compatibilidad con contratos históricos ni sacrificar
simplicidad por consumidores hipotéticos. Conservar información e historia sí es importante:
una conversión explícita del último respaldo es suficiente para sustituir la versión anterior.

## Trabajo que la persona quiere realizar

| Intención                    | Inicio natural                            | Resultado esperado                                                                                  |
| ---------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Capturar algo de interés     | Agregar desde Biblioteca/Inicio           | Con solo un nombre, existe una actividad editable; decide si va a la Lista                          |
| Organizar mi colección       | Biblioteca, búsqueda, etiquetas y filtros | Entender qué tengo, qué me interesa, qué está disponible y qué he hecho                             |
| Preparar cómo realizar algo  | Detalle / selector contextual             | Elegir o dar de alta acceso, plataforma, recurso o entorno en el mismo flujo                        |
| Priorizar muchas actividades | Lista y organizar selección               | Revisar una vista completa y cambiar prioridades/posiciones/asignaciones sin abrir cada editor      |
| Elegir qué hacer ahora       | Inicio / lista sugerida                   | Recomendaciones explicables, válidas, diversas y editables, sin alterar el orden manual             |
| Continuar algo en curso      | Inicio / Plan / detalle                   | Reusar la misma ejecución o comenzar otra por intención explícita; conservar progreso               |
| Registrar lo que hice        | Detalle / Plan / historial                | Terminar, completar, abandonar, anotar o registrar sesión/ejecución anterior sin inventar datos     |
| Mantener mis catálogos       | Recursos, plataformas y contextos         | Crear, revisar impacto, fusionar, reasignar o retirar en lote; nunca 85 ediciones manuales          |
| Cambiar de ámbito            | Selector de espacios                      | Crear un espacio limpio de lectura, aprendizaje o proyectos, con capacidades pertinentes            |
| Recuperar mis datos          | Datos y espacios                          | Respaldo JSON verificable; errores accionables; importación explícita y no destructiva por sorpresa |

## Modelo conceptual de producto (no contrato de almacenamiento)

- Espacio: ámbito independiente, con configuración, catálogos, lista e historia propios.
  El perfil es una plantilla de capacidades, textos y valores iniciales, no una aplicación
  por separado. Una modificación de vocabulario no cambia identidades, relaciones ni hechos.
- Actividad: identidad de lo que deseo realizar. Puede existir sin contenido, acceso,
  plataforma, recurso, calendario, ejecución o entrada de lista.
- Contenido: subdivisión opcional y real de una actividad (campaña/DLC, capítulo, módulo).
  La actividad completa también es un ámbito de ejecución válido; no fabricar un hijo
  principal por necesidad de un formulario.
- Acceso: forma en que obtengo o uso una actividad (propio, préstamo, suscripción,
  edición/licencia); puede vincularse a una plataforma. No duplicar una copia por cada equipo.
- Plataforma/canal: origen, biblioteca, servicio, formato cuando resulta útil. Steam y
  Xbox App no son el mismo concepto que la máquina en que corren.
- Recurso: equipo, herramienta, espacio o medio identificable que utilizo; prioridad y
  rotación por identidad de ese recurso. No representar Windows/Bazzite o Steam/Xbox App
  como máquinas distintas si se trata del mismo equipo.
- Entorno de ejecución: capa opcional, por ejemplo Windows, Bazzite, navegador o aplicación.
  No es obligatorio para consolas, libro físico ni proyecto sin ese contexto. La relación
  plataforma/recurso/entorno describe posibilidades, no hechos que realmente ocurrieron.
- Ejecución: unidad de realización (partida, lectura, cursado, iteración). Es la única
  autoridad sobre su estado, alcance, contexto, avance, resultado y agenda opcional; conserva
  los cambios reales de contexto y la información descriptiva del pasado. Las misiones,
  historial y métricas son vistas derivadas. Una sesión efectuada no equivale a un horario.
- Planificación: intención futura, orden manual, prioridad general, preferencia automática
  o asignación fija, repetición, disponibilidad y restricciones. Debe distinguirse del
  estado de una ejecución y de la selección de resultados de búsqueda.

El bloque 1 definirá exactamente propiedades, relaciones, ámbitos, estados e invariantes.
No congelar las estructuras anteriores ni convertir estas frases en un esquema sin diseñarlo.

## Principios funcionales

1. **Crear antes que clasificar.** La alta mínima solo pide los datos indispensables.
   Lo avanzado aparece cuando aporta valor. Se muestran las consecuencias de cada opción.
2. **Una intención, una operación.** Crear, corregir, continuar, empezar de nuevo, registrar
   pasado, transferir futuro y fusionar identidad son acciones diferentes. Un formulario
   no debe obligar a reconstruir relaciones ni guardar borradores parciales invisibles.
3. **Relaciones heredadas y excepciones.** Declarar compatibilidad general una sola vez,
   aplicar opciones de ejecución por actividad cuando proceda. Distinguir «sin restricción»,
   «sin opciones», «desconocido» y «no aplica»; resolver los casos ambiguos, no suponer
   que toda biblioteca funciona en toda máquina. Cambiar una regla afecta opciones futuras,
   no reescribe lo realmente utilizado.
4. **Conservar historia sin atar el catálogo.** Identidades estables mientras estén vivas y
   snapshots descriptivos en hechos históricos; una fusión de duplicados del mismo equipo
   consolida identidad, una venta o reemplazo entre equipos distintos conserva la identidad
   histórica. Ofrecer vista previa, transacción y deshacer cuando corresponde.
5. **Orden manual y algoritmo independientes.** Solo una acción explícita modifica la lista.
   Prioridad de actividad y prioridad de uso del recurso son conceptos distintos; sugerencias
   recomputables según disponibilidad, dependencias, preferencias y uso real. No simular
   que planificar algo es haberlo realizado.
6. **Errores resolubles.** Formularios validan junto al problema, muestran cómo resolverlo,
   no esconden motivos en tooltips ni cierran hasta confirmar la escritura.
7. **Privacidad y separación.** No mezclar catálogos ni actividad de espacios sin intención;
   copias, filtros y exportaciones respetan el alcance elegido. Una copia completa contiene
   datos privados y debe indicarlo, no aparentar anonimato.
8. **Una tarea, una decisión visual.** Un botón con un propósito, misma semántica,
   jerarquía, feedback y target en todas las pantallas. El texto solo informa o guía.

## Espacios: escenarios de diseño obligatorios

| Perfil        | Captura inicial                                              | Ejecución válida                                                         | Capacidad opcional                                 |
| ------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------ | -------------------------------------------------- |
| Genérico      | «Organizar documentos»                                       | Realizar sin catálogo ni agenda                                          | Notas, objetivos, sesiones                         |
| Videojuegos   | Juego con contenido principal/DLC, accesos en varias tiendas | Partida de juego o contenido; dispositivo físico y entorno si se conocen | Dependencias, wishlist, prioridad de uso, rotación |
| Lectura       | Libro físico o digital                                       | Lectura del libro, página/capítulo, sin dispositivo inventado            | Kindle, préstamos, relectura, páginas/minutos      |
| Aprendizaje   | Curso o tema                                                 | Cursar módulo o curso sin forzar plataforma                              | Módulos, sesiones, horas, metas                    |
| Proyectos     | Proyecto con entregables si se desean                        | Iteración, registro de progreso sin «copias» ni horarios obligatorios    | Recursos, dependencias, objetivos                  |
| Personalizado | Espacio vacío con etiquetas elegidas                         | Mismas reglas del núcleo, nombres elegidos                               | Activar u ocultar capacidades según necesidad      |

Los catálogos no son un requisito de arranque. Crear desde cero es la prueba central.
Una plantilla puede proponer valores, no fabricar datos. Importar un ejemplo debe crear
un espacio de práctica aislado, no reemplazar temporalmente datos reales del espacio activo
sin una necesidad demostrada.

## Organización de navegación (dirección aprobada, detalle en bloque 2)

- **Inicio:** continuar, próximas recomendaciones, alertas realmente accionables y resumen
  opcional; no replicar la Biblioteca ni un menú enorme.
- **Lista:** intención futura, manual / sugerida, filtros, revisión global y selección;
  las ediciones no deben confundirse con cambios de orden o de ejecución.
- **Biblioteca:** inventario, detalle único de actividad y creación / administración de
  contenido, accesos y ejecuciones. Grid/lista comparten funciones, no formularios duplicados.
- **Plan:** ejecuciones actuales y planificadas, agenda opcional como presentación;
  el usuario que no configura fechas sigue pudiendo ver y administrar las misiones.
- **Más:** catálogos, historial, espacios, apariencia, respaldo, diagnóstico; nombres
  definidos por perfil. Los selectores también permiten resolver referencias en contexto.

No fijar aún el número de pestañas secundarias ni las dimensiones: prototipar en bloque 2.
Mantener el lenguaje visual oscuro, violeta/cian, portadas, temas y navegación reconocible.
Reutilizar componentes visuales cuando superen la auditoría, no copiar pantallas ni
controladores antiguos por inercia. Probar lista y detalle con 360/384/412 px, zoom,
tablet y desktop; targets táctiles de al menos 44 px para controles frecuentes.

## Alcance y prioridades

El inventario de capacidades define el alcance de corte a main:

- **Corte:** capacidad necesaria para reemplazar la app sin perder sus trabajos esenciales
  ni sus datos; debe funcionar antes de publicar.
- **Extensión:** se conserva como alcance potencial, no requisito automático de primer corte.
  Decidir en bloques 1/2 y antes de bloque 6 si Alberto la necesita o se difiere
  explícitamente. Preservar sus datos cuando existan aunque la UI aún no se reconstruya.
- **Fuera:** reemplazar con operación más simple o eliminar una implementación/contrato
  que ya no aporta una función de usuario; nunca borrar información silenciosamente.

Core: alta/edición, catálogos y relaciones contextualizadas, ejecución/historia, lista y
rotación, espacios, búsqueda, prioridades, gestión masiva de catálogos, copia portable y
PWA/offline. Agenda y accesibilidad son parte del corte (agenda opcional para la persona,
no puede desaparecer si usa su programación). Campos tipados, metas de periodo, exportaciones
parciales/CSV/ICS, simulador, plantillas y temas avanzados se revisan individualmente, no se
reconstruyen por número de pantallas.

No objetivos: cuentas, backend, sincronización entre dispositivos, marketplace, plugins
por perfil, replicar contratos v1–v5 o conservar todos los ajustes históricos como toggles.
La elección de librerías, storage y estructura corresponde al bloque 3; elegir lo más simple
que cumpla transacciones, recuperación, privacidad y pruebas, sin comprometerlo aquí.

## Qué significa éxito

Una persona que nunca vio Backlog Quest puede crear un espacio, capturar algo, preparar
relaciones, iniciar, continuar o registrar un resultado y reorganizar sus recursos sin ayuda
de un agente ni editar JSON. Alberto puede gestionar su backlog y rotación móvil con
la misma identidad visual, pero sin duplicaciones ni pantallas de mantenimiento por accidente.
La conversión final preserva hechos conocidos y reporta los ambiguos, no exige
migración automática en la app. Ver la matriz de aceptación y los criterios por bloque.
