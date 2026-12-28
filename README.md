# Backlog Quest v4.0.6

Aplicación React + TypeScript + Vite para organizar colecciones de actividades, misiones,
recorridos y planes sin servidor ni cuenta.

## Inicio rápido

Requiere una versión de Node.js compatible con las dependencias declaradas en `package.json`.

```bash
npm install
npm run dev
```

Para generar el sitio estático:

```bash
npm run build
```

La carpeta `dist` queda lista para GitHub Pages o cualquier hosting estático.

## Funciones principales

- Colección y lista completa.
- Misiones activas vinculadas a contenido, modalidad y recurso.
- Calendario dinámico con distintas franjas por día.
- Historial de recorridos y repeticiones.
- Modalidades editables por canal y forma de acceso.
- Agregado rápido dinámico.
- Catálogo configurable de recursos.
- Perfiles de vocabulario genérico, videojuegos, lectura, aprendizaje y proyectos.
- Vocabulario personalizado con valores genéricos de respaldo.
- Laboratorio reversible con seis JSON y 15 ejemplos por tipo de actividad.
- Respaldos completos, importación selectiva y exportaciones parciales.
- Espacios locales independientes con archivo, duplicación y recuperación.
- Campos personalizados tipados, progreso, sesiones reales y metas por periodo.
- Navegación móvil, filtros guardados, plantillas, rotación configurable y estadísticas.
- Persistencia local y service worker.
- Despliegue estático compatible con GitHub Pages.

## Datos

El archivo `src/data/backlog.json` contiene el estado inicial anónimo. Los cambios del usuario se
guardan en `localStorage` y pueden importarse o exportarse como respaldo JSON completo o como conjunto de espacios. La
aplicación importa exclusivamente el documento de espacio v5. El respaldo anterior se convierte por separado; ver [contrato definitivo](docs/CREATION_FINAL_SCHEMA.md).

## Documentación

**Reconstrucción 5.0:** nueva iniciativa en la rama
[`transformation/v5`](https://github.com/Badfriend20/backlog_quest/tree/transformation/v5).
El [paquete de transformación](docs/transformation/README.md) explica el producto y
las etapas; el estado vivo se consulta en
[`PROGRESS.md` de la rama](https://github.com/Badfriend20/backlog_quest/blob/transformation/v5/docs/transformation/PROGRESS.md).
Mientras tanto, la 4.0.6 continúa operativa. Leer [AGENTS.md](AGENTS.md) para retomar
el bloque exacto desde otro chat.

- [Arquitectura](docs/ARCHITECTURE.md): módulos, capas, dependencias y reglas verificables.
- [Especificación funcional](docs/FUNCTIONAL_SPEC.md): comportamiento e invariantes de no regresión.
- [Datos y migración](docs/DATA_AND_MIGRATION.md): persistencia, referencias y compatibilidad.
- [Agregado rápido](docs/QUICK_COPY.md): identidad, deduplicación y flujo de presets.
- [Creación y relaciones](docs/CREATION_AND_RELATIONS.md): auditoría del modelo anterior, como referencia histórica.
- [Auditoría de creación y relaciones](docs/CREATION_UX_AUDIT.md): problemas reproducidos y prioridades.
- [Plan de autonomía de creación](docs/CREATION_UX_ROADMAP.md): fases y casos de aceptación.
- [Creación contextual](docs/CREATION_FLOW.md): contrato de borradores, altas y guardado.
- [Modelo objetivo](docs/CREATION_DOMAIN_MODEL.md) y [seguimiento](docs/CREATION_PROGRESS.md): contrato, recorrido de trabajo y límites.
- [Estilos y temas](docs/STYLING.md): propiedad visual, temas y comportamiento responsivo.
- [Modo offline y caché](docs/OFFLINE_AND_CACHE.md): PWA, Workbox y actualizaciones.
- [Pruebas](docs/TESTING.md): validación automática y revisión manual.
- [Changelog](docs/CHANGELOG.md): historial cronológico de versiones.
- [Renovación 3.0](docs/V3_RENOVACION.md): alcance y decisiones.
- [Checklist de cierre](docs/V3_CHECKLIST.md): evidencia y aceptación pendiente en dispositivo.
- [Lenguaje del dominio](CONTEXT.md): términos funcionales compartidos.
- Decisiones arquitectónicas: [local-first](docs/adr/0001-local-first-sin-backend.md),
  [features y kernel compartido](docs/adr/0002-features-y-kernel-compartido-minimo.md),
  [preservación del historial](docs/adr/0003-preservar-historial-al-desacoplar-relaciones.md) y
  [evolución sin compatibilidad retroactiva](docs/adr/0004-evolucion-sin-compatibilidad-retroactiva.md).

## Comandos principales

```bash
npm run dev
npm run test
npm run generate:examples
npm run format
npm run build
npm run validate
```

`npm run validate` es el criterio automático de terminado: comprueba formato, lint, pruebas,
arquitectura, build y despliegue para GitHub Pages.

## Licencia

Este proyecto no cuenta actualmente con una licencia de código abierto. Todos los derechos están reservados.
