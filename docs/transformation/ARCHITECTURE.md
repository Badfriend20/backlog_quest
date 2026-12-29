# B3 · Arquitectura de Backlog Quest 5

## Decisiones

Reutilizar React 19, TypeScript estricto, Vite 8, Vitest y vite-plugin-pwa/Workbox.
CSS nativo con tokens semánticos; sin dependencia de styled-components ni componentes
del runtime 4.0.6. Añadir Ajv 8.20 (Draft 2020-12, versión presente en el lock de Workbox)
como dependencia explícita: una única schema v6, sin reinterpretar su forma en un
segundo validador. Generar tipos estáticos desde las definiciones y comprobarlos en CI;
las condiciones, formatos y relaciones se validan en ejecución. No backend,
autenticación, Redux ni una nueva abstracción de persistencia generalista.

## Organización y ejecución

- `v5/src/domain/`: tipos generados, validador estructural y semántico I01–I13.
  Las reglas operativas I14–I20 de comandos completos pertenecen a B4/B5.
- `v5/src/application/`: comandos puros workspace → contenido, revisión, contrato
  Repository. Una identidad canónica; vistas derivadas, no contadores ni caché mutable
  de estado de juego. Reidentificación de copias únicamente en campos del contrato.
- `v5/src/persistence/`: implementación nativa IndexedDB. No acceder a la base desde
  un card, formulario o dominio; el coordinador React App conecta los casos de uso.
- `v5/src/platform/`: lectura/descarga de JSON, registro y actualización PWA.
- `v5/src/ui/`: composición, campos, diálogos, botones, tarjetas, editores y estilos.
  Separar composición por feature al introducir B4; no convertir App en un
  controlador monolítico de operaciones de negocio.
- `vite.v5.config.ts`, `tsconfig.v5.json`, `eslint.v5.config.js`, scripts específicos.
  `npm run dev:v5`, `npm run validate:v5`, `npm run preview:v5` (tras build).
  Salida `dist-v5/`, independiente de `dist/` de 4.0.6. No imports al src anterior.
  La prueba de arquitectura bloquea dependencias circulares, imports a legacy e I/O
  de infraestructura en funciones puras/UI (el coordinador usa adaptadores).

## Persistencia, concurrencia y fallos

DB local `backlog-quest-v6`, versión interna IDB 1. Stores `spaces` (keyPath
`space.id`) y `meta` (clave workspace, revisión global, selección, orden y snapshot
anterior). No se leen ni escriben las claves de v4. Una sola transacción readwrite
lee revisión y documentos, comprueba CAS, valida todo, sustituye los documentos
y persiste metadatos/respaldo, resuelve únicamente en oncomplete. Revision es
monótona; commit/recuperación son atómicos. Una operación sin permiso/por cuota
aborta y el UI no publica un resultado exitoso. BroadcastChannel advierte de
cambios, pero CAS protege aunque no llegue una notificación. No aplicar merge
automático por nombre ni guardar en caché otro estado mutable. La recuperación
lee una copia anterior válida aun si el estado actual no valida; no conserva
un estado corrupto como nuevo backup. Un solo snapshot acotado: no es historial
infinito ni reemplazo de exportaciones; el límite de cuota incluye ese snapshot.
El borrado de datos por navegador/dispositivo sigue siendo posible.

La revisión es de workspace para evitar concurrencia contradictoria en selector,
importaciones múltiples y archive/restore. Reescribir los documentos por comando
es una decisión inicial sencilla para escala de usuario único; medir con datos
sintéticos y optimizar escrituras sólo ante evidencia, manteniendo atomicidad.
No hay sincronización remota ni cuentas.

## Espacios y archivo v6

Vacío real sin catálogo por defecto. Nombre obligatorio, perfil sugerido,
capacidades seleccionables (desactivar no destruye). Creación, selección,
renombre, archivo/restauración; copia explícita sólo catálogos o todo, regenerando
IDs y referencias internas (también históricas) y manteniendo etiquetas de
snapshot. Demo sintética separada. Importación de uno o bundle: vista previa
validada y ligada a revisión, detectar colisiones, importar con IDs si no
colisionan, duplicar o confirmar reemplazo; nunca sobrescribir por nombre.
Exportación conserva documento completo y advierte privacidad. Límite de 25 MiB
por importación (archivo grande: dividir por espacio; revisar presupuesto en B6).
No migrador de versiones anteriores, no contacto con respaldo privado.

## Offline y actualización

Service worker de Workbox sólo precache de shell/activos locales, prefijo
backlog-quest-v6, manifest relativo, actualización prompt explícita. Sin caché
de datos privados ni portadas externas; portada remota puede no cargar offline.
La versión de app se muestra como 5.0.0-alpha.3. El desarrollo es local, CI no
publica; un preview real requeriría un origen/scope separado de producción.
No instalar el build 5 en el scope actual de Pages hasta el corte; una PWA del
mismo origen/scope puede interferir aun con una DB distinta. Q12 y aceptación
física siguen en B6.

## Calidad y límites del bloque

- Contrato python sigue siendo oráculo documental. Tests TS repiten 11 ejemplos
  y 31 contraejemplos; validan comandos y datos en doble in-memory, no IDB real.
- `scripts/v5-browser.mjs`: navegador real prueba altas, búsqueda, persistencia,
  tamaños y targets, foco/Escape, export/import, concurrencia, cuota simulada en IDB,
  offline, Back, recuperación real y benchmark. Pipeline en rama; no despliegue. Gate visual B2 también incluido y aprobado.
- Presupuesto provisional: JS inicial <= 450 KiB sin compresión / <=150 KiB gzip,
  shell <=500 KiB (incluye iconos), validación sintética de 5.000 títulos <2 s.
  Benchmark navegador 1.000 títulos (384 px, CI final): entrada 355 ms,
  búsqueda 463/463/447 ms, guardado 931 ms y recarga 356 ms; límites
  provisionales 8s/3s/5s/5s. Ranking sólo B5; datos sintéticos sin relaciones
  masivas, revisar benchmark relacional y paginación en B4/B5.
- No están implementados edición completa, reglas operativas, fusión de recursos,
  planificación, historial, gestión de temas personalizados ni CRUD B4/B5.
  Importa y conserva esos campos sin editar; Midnight es fallback para tema custom.
  No publica la app incompleta, ni expone navegación a vistas sin función.
- Gate real CI [52345233192](https://github.com/Badfriend20/backlog_quest/actions/runs/52345233192)
  verde en 64d3956, 55 capturas revisadas, 5 viewports, axe grid/claro, Back/Escape y
  foco. Chromium no disponible localmente; aceptación física, teclado virtual,
  todos los temas y actualización entre releases permanecen B6. No declarar AC
  transversales aprobados para toda la app, revalidar al introducir nuevos flujos.

## B6.01 · reconciliación del núcleo

Las limitaciones históricas B3 listadas arriba no describen el runtime actual.
Detalle, catálogos, plantillas y ejemplos pasan a chunks lazy precacheados;
bundle inicial 490,32 kB (142,07 kB gzip), precache 572,32 KiB, todavía mayor
que el presupuesto provisional raw/shell. B6.04 mide y optimiza. Historial es
read model por snapshots y sesiones, no otro almacén; preferencias de navegación
son volátiles por espacio. Additions del borrador de ejecución se validan y
persisten con ésta en un commit único. Copia de espacio por modos: catálogos,
catálogos/configuración, biblioteca/Lista sin historia, completo, con IDs nuevos y
referencias coherentes. No hay cambio de esquema ni migración del respaldo ya
convertido. Véase [B6_RECONCILIATION.md](B6_RECONCILIATION.md).

## B6.04 · carga inicial y SW seguro
Vistas bajo demanda, componentes compartidos independientes de páginas.
Manifest define cierre estático; el precache contiene todos los chunks.
Presupuesto inicial 450 KiB raw/150 gzip y shell 500 KiB se mantienen;
límite provisional adicional 600 KiB de caché offline completa.
Medido: 429,93/127,05/468,69/577,27 KiB respectivamente.
Actualización manual comprueba cliente único del scope, borrador y operación
bloqueante y no recarga otras ventanas silenciosamente. Dos builds reales
en Chromium validan la transición sin pérdida de datos. No supone aceptación
física ni publicación. Ver [B6_GATE.md](B6_GATE.md).
