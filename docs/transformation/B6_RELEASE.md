# B6.05 · preparación de release y recuperación

Fecha: 29-12-2026. **Solo preparación técnica.** B6.04 CI verde sobre
b766561. Main sigue en 4.0.6 (fadad1f13ac2669a5efd2f2840cdc236e968ae9c).
No se ha aprobado Q12, no se ha desplegado preview, ni se modifica el
workflow de Pages de producción. El procedimiento requiere revisión y
autorización de Alberto antes de ejecutar el corte B6.06.

## Protección y alcance

- La app 4.0.6 usa localStorage `backlog-quest:*:v5` y selección de espacio
  en sessionStorage; 5.0 usa IndexedDB `backlog-quest-v6`. Ningún código
  nuevo lee, borra o migra automáticamente esas claves antiguas.
- Respaldo original completo v5 y conversión v6/auditoría existentes fuera
  de Git y CI, round-trip exacto B6.04. No publicar la copia privada.
  Antes del corte Alberto exporta otra vez **todos** sus espacios de v4,
  verifica apertura, conserva original y confirma si cambió. Si cambió,
  repetir B6.02–03 con las decisiones Q11 y validar de nuevo.
- No borrar datos de sitio, desinstalar PWA, vaciar localStorage/IndexedDB,
  ni cambiar scope para «reparar» actualización; eso puede destruir datos.
  Si se vuelve a v4, los datos escritos después del corte en v6 quedan
  separados y no se convierten de vuelta. Exportar v6 completo antes de rollback.
- Código/caché/estado son problemas distintos: un rollback de artefacto no
  revierte hechos del usuario. No forzar ref ni descartar cambios nuevos de main.

## Build candidato

El default de rama sigue siendo 5.0.0-alpha.5. El build con
`VITE_BQ_VERSION` sincroniza indicador UI, manifest y
`dist-v5/version.json` (version, schemaVersion 6). El archivo de versión
no se añade al precache: control de publicación se verifica por red,
no con la copia que pueda servir un SW anterior. `node scripts/v5-check-release.mjs`
verifica el grafo, assets, metadata y allowlist de ficheros publicables. No se
incluyen backups, ni ejemplos privados ni código legacy dentro del artefacto.
Se mantiene package/lock 4.0.6 por ahora: describe la app publicada/legacy;
B6.06 debe ajustar coherentemente metadata de release y router sin romper
pruebas del legado. No se etiquetó versión 5.0.0.

### Ensayo de rollback local

`npm run build && npm run check:pages && npm run build:v5`, seguido de
`node scripts/v5-b6-cutover-browser.mjs`: mismas URL/origen aislados y
dos builds reales, fixture sintético v4 y ejemplo v6; cambiar artefacto
v4 → v5 → v4 → v5, comparar localStorage antiguo, export v6 exacto tras
volver. El ensayo de almacenamiento pasó con **serviceWorkers bloqueados**.
Intentos de activar el SW legacy en el servidor local no alcanzaron
estado activo (30 s, también con register explícito); no se afirma que
el traspaso entre workers legacy/nuevo esté comprobado. No es una prueba
del dispositivo. B6.04 verificó dos builds v5 reales con SW y borradores,
pero no sustituye el cruce legacy. Verificación del cruce/scope en
instalación física sigue siendo gate de corte/Q12, junto con prueba de
arranque/reapertura y actualización de versión.

## Q12: opciones antes de publicar

Recomendada: preview HTTPS con **origen distinto** de Pages actual (no
solo otra ruta, pues IndexedDB se comparte por origen), sin datos privados
en el servidor ni pipeline. Build congelado, commit/version visibles, acceso
por Alberto, prueba con fixture y carga local manual de v6 si desea.
No copiar datos entre instalaciones por scripts ni cambian las claves de
producción. Confirmar: proveedor/origen disponible, método de acceso y
aceptación del usuario. Alternativa: ensayo local en host seguro; si no
puede acceder desde teléfono, no equivale a aceptación física.
Si decide corte controlado directo, explicar que no será prueba previa a
producción y acordar ventana y rollback explícito; no hacerlo por inferencia.

## Lista de corte B6.06 (todavía no ejecutada)

1. Verificar HEAD main y transformation, ejecutar CI del árbol candidato,
   confirmar scope y aprobación de Alberto, confirmación de respaldo vigente,
   guardar el commit estable y artefacto 4.0.6 identificados por hash.
2. En commit específico y revisado, dirigir Pages a `dist-v5` exclusivamente;
   setear versión 5.0.0 aprobada y validar build/metadata. El workflow actual
   despliega automáticamente push a main: no hacer merge antes de autorización.
   Mantener fuente legacy y script/compilación 4.0.6 durante aceptación.
3. Ejecución Pages: comprobar workflow y URL real, `version.json` por HTTP,
   hashes de HTML/JS/CSS, manifest/scope y SW servido; comprobar instalación
   al cerrar todos los clientes de la versión vieja y abrir en línea. No
   saltar a propósito la protección de borrador ni borrar datos del sitio.
4. Alberto verifica que versión y perfil son correctos, importa v6 local,
   recarga/exporta, abre Inicio/Lista/Biblioteca/Plan, modifica una prueba,
   abre tema/ajustes, comprueba compatibilidad de dispositivos, agenda,
   offline y actualización de la PWA. Guardar conclusiones sin datos privados.
5. Ante corrupción, imposibilidad de abrir/actualizar, pérdida de datos o
   defecto crítico: detener edición, exportar v6 si es posible; revertir
   commit de corte por nuevo commit (sin force push), validar y desplegar
   artefacto estable de 4.0.6. Verificar version.json por red, cierre/reapertura
   en línea, datos legacy intactos. Si el SW instalado no cambia, conservar
   datos y diagnosticar registro/caché; no limpiar almacenamiento. No
   importar v6 en 4.0.6, no inventar conversión inversa.
6. Registrar versiones/commits/deploy, checklists AC-28/aceptación física por
   separado, decisión de rollback si procede, README/route de mantenimiento.
   Archivar rama de transformación solo al concluir y preservar historia.

B6.05 no está cerrada hasta decidir Q12, acordar corte/recuperación y
comprobar el candidato definitivo en el entorno elegido. No promover main.

Validación local de preparación: `npm run validate:v5` (118+5 pruebas,
presupuestos 429,93 / 127,05 / 468,77 / 577,35 KiB, metadata y allowlist)
aprobada; build temporal con 5.0.0-rc.1 y verificador aprobado, sin release.
Repetición postmetadata de rollback de almacenamiento y actualización
entre dos builds v5 aprobada. CI de preparación [52562378514](https://github.com/Badfriend20/backlog_quest/actions/runs/52562378514) aprobada sobre c5ec972: gates B2–B6, build legacy/check:pages y ensayo de rollback de almacenamiento. No se ejecutó despliegue.

Diagnóstico adicional: Vite preview directo de 4.0.6 permitió que el SW legado
alcanzara estado `activated`, pero Chromium local no presentó
`navigator.serviceWorker.controller` incluso después de recargar y reabrir.
El proxy HTTP de las dos previews también alcanzó activo sin controlador.
No se resolvió ese límite del ensayo y no se cambia código legacy; se conserva
la prueba reproducible de almacenamiento aprobada y el gate de transición
instalada como pendiente. No inferir que la PWA física presenta ese fallo.

## Autorización B6.06 (29-12-2026)
Alberto confirmó que no dispone de prueba previa y solicitó main con el gate técnico completo. Se preserva `rollback/4.0.6-pre-v5` en el commit estable `fadad1f13ac2669a5efd2f2840cdc236e968ae9c`. Respaldo v6 previo y original fuera de Git; no se ha recibido uno posterior. Candidato 5.0.0: package/lock, UI, manifest y version.json coherentes, comandos por defecto del runtime nuevo; compilar legacy con build:legacy. Pages publica dist-v5 y compara hashes SHA-256 de los archivos públicos; prueba Chromium móvil sintética de importación, offline y exportación. Si se necesitase rollback de código, crear un **nuevo commit** en main restaurando el árbol de la rama de recuperación (git restore --source=rollback/4.0.6-pre-v5 --staged --worktree :/ desde raíz tras comprobar ref/árbol), desplegar el workflow estable y comprobar versión pública. No force push, no borrar datos de sitio. B6.05 se cierra en alcance técnico, Q12 acordada; B6.06 todavía en validación del candidato. Aceptación física no disponible; ensayo instalado legacy no concluyente.

Validación local de 5.0.0 (candidato): 118+5 pruebas y gates de build, 29 archivos HTTP con hash exacto en ruta /backlog_quest/, navegador Chromium fresco con SW activo y controlado, offline y exportación sintética idéntica. Ensayos de actualización v5 y almacenes legacy aprobados; round-trip privado exacto sin modificación del original. Pendiente de CI del mismo árbol y despliegue, no equivale a prueba de instalación legacy o física.

## Publicación completada y comprobada
Candidato `04236eab5340d58ad4ccb05772958e2399620bdd` aprobó CI [52566021776](https://github.com/Badfriend20/backlog_quest/actions/runs/52566021776). Main se avanzó sin force, con la rama anterior intacta. El despliegue [52566752957](https://github.com/Badfriend20/backlog_quest/actions/runs/52566752957) completó los 3 jobs build/deploy/verify. URL real: https://badfriend20.github.io/backlog_quest/. Verify job 162649200468: 29 archivos públicos idénticos por SHA-256; Chromium fresco, versión 5.0.0, SW activo, reload offline, rutas lazy y exportación sintética exacta. El árbol de recuperación `770756033eae6c42858d25585a3ae3c0cd1db9c7` se comparó contra el commit estable anterior con cero diferencias de archivos. No hubo rollback. El usuario no dispone de prueba física previa; la aceptación física y cruce de instalación legacy quedan no comprobados, sin solicitar una prueba ni afirmar que se practicó. Se cierra B6.06 en el alcance acordado; mantenimiento desde main.
