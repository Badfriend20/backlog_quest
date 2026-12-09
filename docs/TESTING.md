# Pruebas y validación

Los escenarios que necesitan juegos, copias, dispositivos o misiones usan una fixture sintética de `shared/testing`. No deben depender del JSON inicial de producción, que intencionalmente permanece vacío y anónimo.

## Pirámide actual

Vitest prueba seams puras y estables:

- agregado rápido: clave, etiqueta configurable, selección global, deduplicación, recencia y copias sin dispositivos preseleccionados;
- creación de presets personalizados;
- normalización y reconstrucción de presets;
- normalización, persistencia y fusión de plataformas con conservación de referencias;
- tema claro;
- pausar, aplazar, enviar al final, terminar y activar misiones.
- rotación sugerida: prioridad, orden manual, historial por recurso, restricciones, diversidad,
  pins, fecha inyectada e inmutabilidad.
- movimiento directo de recomendaciones: destinos relativos, continuidad, estado, pins, límites,
  bitácora y efecto sobre la posición observada por la rotación.
- importación: formato actual válido y normalizable, rechazo de formatos anteriores, desconocidos o
  sin estructura suficiente.
- prioridad inline: mutación exclusiva de la actividad objetivo, aceptación del catálogo, estructura
  semántica de Biblioteca y presencia del editor sin retirar acciones de Misión o Lista.
- jerarquía de cards: eliminación visible solo al editar relaciones, acciones frecuentes de misión
  separadas del menú contextual y controles compartidos de reordenamiento con límites accesibles.

Las pruebas usan resultados literales de la especificación, no replican el algoritmo dentro del test.

- popovers dismissibles: estado inicial, toggle, pointerdown interior/exterior, Escape, foco y
  limpieza de listeners mediante un entorno DOM ligero de Vitest.
- botones de icono: tipo seguro por defecto, contenido, disabled, atributos ARIA y callback.

## Comandos

```bash
npm run test
npm run lint
npm run check:architecture
npm run build
npm run validate
```

`npm run build` ejecuta Vite y `vite-plugin-pwa` genera dentro del mismo proceso `dist/sw.js`, el runtime de Workbox y `dist/manifest.webmanifest`. El registro controlado se integra en el JavaScript compilado mediante `PwaUpdatePrompt`.

`validate` debe pasar antes de entregar. Añadir una regresión requiere primero una prueba roja en la seam pública que reproduce el síntoma y después el cambio mínimo que la vuelve verde.

`npm run lint` analiza todo el proyecto con TypeScript ESLint, React Hooks, SonarJS y el perfil estricto de accesibilidad JSX. También activa `jsx-a11y/prefer-tag-over-role`, que reproduce localmente los avisos de Sonar sobre preferir elementos HTML semánticos frente a roles ARIA.

## Checklist manual de UI

- Tema Claro: inputs, selects, textareas, placeholders y selectores nativos son legibles.
- Copias: aparecen todas las combinaciones globales a lo ancho disponible; las existentes están deshabilitadas sin ocultar otras.
- Configurar: el modal muestra todos los presets y los campos configurables, excepto dispositivos.
- Propiedades: ocultar deshabilita el texto visible; al mostrarlo se respeta el máximo de 24 caracteres.
- Tema personalizado: cada color se persiste al cambiar de vista.
- Portabilidad: solo se muestran **Exportar JSON** e **Importar JSON**; el selector nativo permanece oculto.
- Inicio y Lista: Camino sugerido y Rotación sugerida permiten activar o mover hacia abajo; los
  destinos anteriores y las posiciones fijadas permanecen deshabilitados.
- Recursos: no existe un campo de rol manual; Balance muestra actividad activa, notas o el fallback
  discreto correspondiente.
- Actualización PWA: una versión nueva queda en espera hasta pulsar **Actualizar** en el aviso.
- Vista compacta: reduce espacios en Inicio, Biblioteca y Lista sin ocultar información.
- Biblioteca: cambiar el orden no modifica posiciones de Lista y los cerrados quedan al final en el orden predeterminado.
- Prioridad inline: Biblioteca abre General solo desde su contenido; Biblioteca, Misión y Orden
  manual cambian `Activity.priority`, cierran el menú al seleccionar o pulsar Escape y permiten
  Deshacer. Revisar el menú y el wrapping a 320, 390, 760 píxeles y en escritorio, incluidos pin y
  prioridad juntos en Lista, sin overflow horizontal.
- Partidas: eliminar una vinculada conserva la misión con alerta; editarla o cerrarla vuelve a crear el vínculo.
- Copias: eliminar una vinculada conserva misión y partida, limpia la preferencia de Lista y muestra `Sin copia` sin borrar las descripciones históricas.
- Alertas de misión: `Sin contenido` abre General; `Sin copia` abre una copia nueva; `Sin partida` abre una partida nueva y queda deshabilitada hasta que existan copia y contenido.
- Contenidos: renombrar sincroniza los snapshots; eliminar desacopla misión y partida conservando título y tipo históricos.
- Creación de partidas: siempre comienza con una copia y un contenido válidos; eliminar cualquiera posteriormente sigue permitido.
- Agenda: una regla heredada conserva sus días al migrar y cada uno recibe la franja preferida anterior.
- Agenda multirranja: `generateSchedule` respeta la franja de cada combinación día/franja y `activateMission` guarda la lista completa.
- Activadores de agenda: agrupar sesiones produce una sola entrada por franja; alternar un día no duplica la franja ni modifica los demás días.
- Conflictos: solo bloquean sesiones que coinciden simultáneamente en día y franja.
- Tooltips: cursor y teclado no quedan recortados en las chips inferiores.
- Relaciones: a 320, 390 y 760 píxeles, Eliminar, Cerrar sin guardar y Guardar y cerrar envuelven
  sin solaparse; eliminar continúa abriendo confirmación.
- Menú de misión: muestra Pausar, Enviar al final, Editar actividad y Abandonar, cierra con Escape o
  clic exterior y conserva contraste en todos los temas.
- Reordenamiento: Queue y Contenidos usan targets de 34 píxeles; pins y extremos permanecen
  deshabilitados y los callbacks conservan su dirección.

## Incorporar nuevas pruebas

Colocar pruebas junto al módulo (`*.test.ts`). Probar interfaces y resultados observables; no mocks de funciones internas. Si una operación no puede probarse sin atravesar UI, primero evaluar si falta una seam pura.

## Validación de la renovación 3.0

Los workflows `validate-v3.yml` y `browser-v3.yml` ejecutan compilación, Vitest, arquitectura,
texto, ESLint y Prettier sin modificar archivos, además de aceptación Playwright/Chromium.
Los scripts `smoke-v3.mjs` y `smoke-phase4.mjs` a `smoke-phase8.mjs` cubren el flujo acumulado,
incluidas accesibilidad axe, seis perfiles, recuperación, PWA y 1000 actividades sintéticas.
El escenario de fase 8 cubre campos tipados, progreso, objetivos por periodo, espacios y archivos
parciales. Las pruebas unitarias simulan el rechazo de escritura por cuota.

La auditoría privada se ejecuta localmente con el migrador compilado, nunca con respaldos subidos
a CI. Ver [fase 8](V3_FASE_8.md). La aceptación física se realiza sobre GitHub Pages según el
[guion manual de fase 7](V3_FASE_7.md), con instalación, actualización, Back, TalkBack, teclado,
orientación y almacenamiento.
