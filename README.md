# Backlog Quest 5.0

Organizador local de colecciones, actividades, partidas y planificación.
React, TypeScript y Vite; PWA sin servidor ni cuentas.

## Inicio rápido

Con Node.js 24:

```bash
npm ci
npm run dev
npm run validate
npm run build
```

`dist-v5/` contiene el artefacto publicable. El runtime está en `v5/src/`;
`npm run preview` sirve el build. GitHub Pages publica exclusivamente ese
directorio y comprueba por HTTP los hashes de los archivos compilados y un
recorrido real en Chromium con un espacio sintético.

## Funciones principales

- Biblioteca y lista manual/sugerida, prioridades, posiciones fijas y rotación.
- Recurso físico y entorno separados, accesos, plataformas, excepciones y contenido.
- Misiones, recorridos, progreso acreditado, historial, sesiones y agenda.
- Catálogos, presets, perfiles de vocabulario y temas.
- Espacios independientes, duplicación, búsqueda, filtros guardados, respaldo completo y restauración.
- Persistencia local, interfaz responsiva, offline y actualizaciones manuales.

Simulador de rotación, temporizador, gráficas/CSV/ICS, gestión avanzada
de temas y portabilidad parcial se difirieron explícitamente; los datos,
pesos de rotación, agenda, presets y respaldo completo se conservan.

## Actualizar desde 4.0.6

Los formatos son distintos: la versión 5.0 usa **esquema JSON v6** e
IndexedDB `backlog-quest-v6`, sin borrar ni leer automáticamente el
localStorage usado por 4.0.6. El respaldo v5 original debe mantenerse
fuera del repositorio. Para cargar el respaldo convertido v6, abrir
Configuración → Importar respaldo v6 y seleccionar el archivo privado.
La app ofrece un espacio vacío cuando aún no se han importado datos.
No borrar datos del sitio para actualizar o recuperar una instalación.
Cerrar formularios y otras ventanas abiertas antes de aplicar una
actualización, y abrir con conexión.

## Documentación y mantenimiento

- [AGENTS.md](AGENTS.md): reglas de continuidad y elección del runtime.
- [Transformación](docs/transformation/README.md): arquitectura, decisiones, datos y seguimiento.
- [PROGRESS](docs/transformation/PROGRESS.md): checkpoint y aceptación.
- [Release y recuperación](docs/transformation/B6_RELEASE.md): procedimiento de corte y rollback.
- [Changelog](docs/CHANGELOG.md): historial de versiones.

La fuente de mantenimiento de 5.0 es `main` desde su corte. La rama
`transformation/v5` conserva la historia de reconstrucción y las decisiones.
El runtime 4.0.6 en `src/` y las instrucciones históricas de `docs/`
se conservan exclusivamente para recuperación. No es otra app por mantener.
La rama `rollback/4.0.6-pre-v5` fija la producción anterior. Para compilar
el artefacto de recuperación por separado: `npm run build:legacy` y
`npm run check:pages:legacy`.

## Licencia

Todos los derechos reservados.
