# Creación y relaciones: referencia histórica de Backlog Quest 3.0

Estado documentado: Backlog Quest 3.0, `main` en `5cb28d7` (23-12-2026).
Este documento conserva el comportamiento anterior a la refactorización. El contrato publicado de 4.0.0 se documenta en [CREATION_FINAL_SCHEMA](CREATION_FINAL_SCHEMA.md), [CREATION_FLOW](CREATION_FLOW.md), [CREATION_EXECUTION_FLOW](CREATION_EXECUTION_FLOW.md) y [CREATION_WORKSPACE_FLOW](CREATION_WORKSPACE_FLOW.md). La
[ADR 0004](adr/0004-evolucion-sin-compatibilidad-retroactiva.md) permite rediseñar el modelo
y reemplazar el formato histórico. Complementa
[CONTEXT.md](../CONTEXT.md), [especificación funcional](FUNCTIONAL_SPEC.md) y
[contrato de datos](DATA_AND_MIGRATION.md). Para las deficiencias verificadas, ver
[auditoría](CREATION_UX_AUDIT.md); para decisiones de mejora, ver [plan](CREATION_UX_ROADMAP.md).

## El modelo en palabras del usuario

| Concepto neutral | Videojuegos         | Ejemplo de valor                        | Para qué sirve                                                                    |
| ---------------- | ------------------- | --------------------------------------- | --------------------------------------------------------------------------------- |
| Actividad        | Juego               | DOOM Eternal                            | El título que quiero registrar, ordenar y seguir.                                 |
| Contenido        | Contenido           | Campaña principal / The Ancient Gods    | Qué parte del juego quiero realizar.                                              |
| Canal            | Plataforma          | Steam / Nintendo Switch                 | Dónde está disponible la modalidad. No es el equipo físico.                       |
| Forma de acceso  | Propiedad           | Acceso propio / Suscripción             | Cómo tengo acceso. Es un catálogo de textos.                                      |
| Recurso          | Dispositivo         | Xbox ROG Ally X / Switch 2              | Con qué equipo puedo realizarlo.                                                  |
| Modalidad        | Copia               | Steam · Acceso propio · Xbox ROG Ally X | Una forma de acceder al juego; puede habilitar varios dispositivos.               |
| Recorrido        | Partida             | Campaña, en Steam, desde cierta fecha   | Una ejecución de un contenido. No es la licencia ni una sesión individual.        |
| Misión           | Misión              | Estoy jugando la campaña ahora          | Seguimiento operativo que enlaza un recorrido, su copia, contenido y dispositivo. |
| Sesión real      | Sesión real         | Jugué 45 minutos hoy                    | Tiempo registrado en el juego; no equivale a una misión ni a una partida nueva.   |
| Regla de agenda  | Horario             | Lunes, día, 30–60 min                   | Plan recurrente de una misión. No acredita tiempo realizado.                      |
| Entrada de lista | Posición en backlog | Juego en posición 3                     | Orden planeado, independiente del orden de biblioteca.                            |

Una partida no significa necesariamente una partida guardada dentro del videojuego. Es un
registro de ejecución que puede abarcar desde el inicio hasta el final, con pausas y sesiones.
Una copia tampoco significa que el usuario deba comprar el título nuevamente al instalarlo
en un segundo dispositivo: una misma copia puede tener varios dispositivos asociados.

### Grafo de relaciones (cardinalidad conceptual)

```mermaid
flowchart TD
  E[Espacio local] --> A[Actividad]
  E --> P[Catálogo de canales]
  E --> R[Catálogo de recursos]
  E --> O[Formas de acceso]
  A --> C[Contenido 0..n]
  A --> V[Modalidad 0..n]
  A --> J[Recorrido 0..n]
  A --> Q[Entrada en lista]
  V --> P
  V --> O
  V -->|0..n habilitados| R
  P -->|compatibilidad general| R
  J -->|contenido elegido| C
  J -->|modalidad elegida| V
  J -->|0..1 usado| R
  M[Misión] --> A
  M --> C
  M --> V
  M --> R
  M --> J
  M --> S[Regla de agenda opcional]
  A --> T[Sesiones reales 0..n]
```

Las flechas hacia catálogos representan relaciones, no propiedad ni copias de entidades.
Los recorridos y misiones antiguos pueden quedar desacoplados si se elimina una referencia.
Las formas de acceso se guardan por texto, no por ID. Los demás vínculos se apoyan en IDs y
conservan algunos textos históricos.

### Dos niveles de compatibilidad que no deben confundirse

1. Un canal define qué recursos podrían utilizarlo (`Channel.compatibleResourceIds`).
   Una propiedad ausente significa sin restricción general; una lista vacía significa ninguno.
2. Una copia selecciona cuáles de esos equipos están habilitados para esa licencia concreta
   (`ActivityVariant.deviceIds`). Una lista vacía significa no haber asignado dispositivos.
3. Una misión nueva exige uno de los recursos activos que estén habilitados en esa copia y sean
   compatibles con el canal (`selectableCopyDeviceIds`).

Ejemplo: Steam admite Laptop y Ally; puedo tener un juego de Steam habilitado para ambos, pero
activar una misión usando solo Ally. Una licencia de Nintendo es otra copia del mismo juego,
no otro juego en biblioteca, si lo que quiero seguir es el mismo título.

## Nombres internos y persistencia

| Entidad           | Contrato TypeScript                 | Ubicación de respaldo `schemaVersion: 2`     |
| ----------------- | ----------------------------------- | -------------------------------------------- |
| Actividad         | `Activity`                          | `games[]`                                    |
| Contenido         | `ActivityContent`                   | `games[].contents[]`                         |
| Modalidad         | `ActivityVariant`                   | `games[].copies[]`                           |
| Canal             | `Channel`                           | `catalogs.platforms[]`                       |
| Forma de acceso   | texto de catálogo                   | `catalogs.ownership[]`; `copies[].ownership` |
| Recurso           | `Resource`                          | `platforms[]`                                |
| Recorrido         | `Journey`                           | `games[].playthroughs[]`                     |
| Misión            | `Mission`                           | `missions[]`                                 |
| Lista             | `QueueItem`                         | `queue[]`                                    |
| Regla / excepción | `ScheduleRule` / `ScheduleOverride` | `scheduleRules[]` / `scheduleOverrides[]`    |
| Sesión real       | `ActualSession`                     | `games[].sessions[]`                         |

La aparente inversión de `platforms` y `catalogs.platforms` es histórica. No trasladar estas
claves del JSON a las etiquetas del usuario. `shared/kernel/quest.ts` es la fuente del contrato;
`backlog/infrastructure/migration.ts` adapta respaldos compatibles. El vocabulario se resuelve
por espacio desde `shared/vocabulary/vocabulary.ts`.

## Receta actual: dar de alta y comenzar un juego

La siguiente secuencia funciona aunque no haya un JSON previo, pero tiene varios puntos de
fricción (ver auditoría). Los nombres se describen para el perfil Videojuegos.

1. Ir a Configuración → Vocabulario → Videojuegos si el espacio no usa este perfil.
2. Pulsar **+ Juego** y proporcionar nombre. Crear agrega el juego a biblioteca y al final de
   Lista. Si no se especificó ningún contenido, se crea `Contenido principal` automáticamente.
3. Abrir el juego desde Biblioteca → **Editar juego** → pestaña Copias → **+ Agregar copia**.
4. Elegir o crear la plataforma inline (`+ Crear plataforma`, nombre y Agregar). Elegir propiedad.
   Si hay dispositivos compatibles, seleccionarlos. Los otros campos de la copia son prioridad,
   estado, sesión ideal, notas y declaración de progreso entre copias.
5. **Guardar y cerrar** la copia. Si el juego ya existe, este botón persiste la relación sin
   guardar los otros cambios generales. Si es un juego aún nuevo, solo modifica el borrador
   hasta pulsar Crear. Las plataformas creadas inline se guardan inmediatamente en ambos casos.
6. Si no existe el dispositivo, salir de edición, ir a Dispositivos (dentro de Más en móvil),
   **+ Dispositivo**, nombre, tipo, compatibilidad y **Agregar recurso**. Volver a editar la
   copia y seleccionarlo. La propiedad adicional se administra en Configuración → Formas de acceso.
7. Si quiero un DLC u otra parte, editar juego → General → Contenidos → **+ Agregar contenido**.
   Nombrar y guardar. El tipo Principal, Complemento, Repetición o Personalizado es descriptivo.
8. Abrir **Activar misión** desde Biblioteca o el detalle. Elegir contenido, copia y dispositivo;
   ajustar horario/duración (puede quedar sin franjas). Activar crea o reutiliza una partida
   automáticamente, actualiza la lista, el estado del juego y la agenda.
9. No es necesario crear una partida manual antes de activar una misión. La pestaña Partidas
   permite registrar otra ejecución o historia previa, pero exige una copia y contenido para
   iniciar su formulario. Puede guardarse sin dispositivo.

Para registrar un juego que aún no poseo, basta el nombre y el estado correspondiente. No
necesito inventar una copia ni una partida.

## Espacios distintos y vocabulario

Configuración → Espacios independientes permite crear y abrir, cambiar, renombrar, duplicar,
archivar, vaciar o exportar espacios. Un nuevo espacio se construye desde el documento actual:
se vacían juegos, lista, misiones, reglas y excepciones de agenda, bitácora, objetivos de periodo
y agregados rápidos; se heredan dispositivos, canales, formas de acceso, perfil, tema y gran
parte de preferencias/plantillas. Duplicar, en cambio, copia el documento del espacio elegido.

Crear un nuevo espacio no permite elegir el perfil ni cuáles catálogos reutilizar. Para usarlo
como biblioteca de libros, abrir después Configuración → Vocabulario → Lectura. Cambiar el
vocabulario no transforma los catálogos heredados ni modifica relaciones/IDs existentes.

| Perfil      | Actividad | Modalidad | Canal      | Recurso     | Recorrido | Contenido  |
| ----------- | --------- | --------- | ---------- | ----------- | --------- | ---------- |
| Genérico    | Actividad | Modalidad | Canal      | Recurso     | Recorrido | Contenido  |
| Videojuegos | Juego     | Copia     | Plataforma | Dispositivo | Partida   | Contenido  |
| Lectura     | Libro     | Edición   | Formato    | Medio       | Lectura   | Sección    |
| Aprendizaje | Curso     | Modalidad | Plataforma | Recurso     | Recorrido | Módulo     |
| Proyectos   | Proyecto  | Enfoque   | Entorno    | Herramienta | Ciclo     | Entregable |

El perfil personalizado permite cambiar estos nombres; si alguno está vacío, usa el genérico.
Los conceptos y reglas continúan siendo los mismos. No es necesario tener un JSON para
escoger un perfil.

En almacenamiento, el principal mantiene `backlog-quest:data:v2` y los secundarios utilizan el
sufijo del ID de espacio. El cambio de espacio guarda el actual y recarga la aplicación.
No confundir la demostración reversible con crear un espacio, ni importar un respaldo con añadir
relaciones manualmente. Ver [Datos y migración](DATA_AND_MIGRATION.md).

## Si algo se elimina

- Contenido: se conservan partidas y misiones con título/tipo históricos y sin su ID.
- Copia: se desacoplan recorridos, misiones y preferencia de lista; no se elimina el juego.
- Partida: se elimina del historial editable; la misión queda sin partida y la bitácora persiste.
- Dispositivo: no se puede eliminar mientras tenga referencias; puede desactivarse.
- Canal: debe conservarse, o fusionarse y reasignar referencias, antes de desaparecer.
- Forma de acceso: quitar una opción del catálogo conserva el texto histórico de copias existentes.

Las alertas de relaciones faltantes de las misiones activas permiten acceder a reparación, pero
no cubren toda incoherencia semántica. Conservar historial desacoplado es deliberado;
no se deben reconstruir referencias inventadas al editar o importar.

## Dónde vive cada responsabilidad

| Área                                    | Fuente principal                                                                                          |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Crear y editar registros                | `features/games/ui/GameEditor.tsx`, `useGameEditor.ts` y sus tres controladores                           |
| Información legible del título          | `features/games/ui/ActivityDetail.tsx`                                                                    |
| Alta y relaciones de equipos            | `features/devices/ui/PlatformsView.tsx`, `DeviceEditorModal.tsx`                                          |
| Catálogos globales del espacio          | `features/settings/ui/*CatalogSection.tsx`, `PlatformSettingsSection.tsx`, `OwnershipSettingsSection.tsx` |
| Crear y activar misiones                | `features/missions/ui/MissionEditor.tsx`, `features/backlog/domain/backlog.ts`                            |
| Altas, sincronización y desacoplamiento | `features/backlog/application/backlogMutations.ts`                                                        |
| Compatibilidad, etiquetas y alertas     | `shared/kernel/questSelectors.ts`, `shared/kernel/integrity.ts`                                           |
| Espacios                                | `features/settings/ui/WorkspaceSettings.tsx`, `shared/kernel/workspaces.ts`, almacenamiento de navegador  |
| Persistencia, notificaciones y deshacer | `features/backlog/application/useBacklogCommands.ts`                                                      |
