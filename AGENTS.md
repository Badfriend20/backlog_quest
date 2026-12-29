# Guía de continuidad de Backlog Quest 5.0

## Fuente de verdad y elección del trabajo

- Para mantenimiento, correcciones y funcionalidades de 5.0 **tras el corte**,
  partir de `main` actualizado y comprobar [PROGRESS](docs/transformation/PROGRESS.md)
  de esa rama. El runtime vigente es `v5/src/`, contrato JSON v6.
- Si el corte B6.06 todavía no se ha completado, la rama `transformation/v5`
  sigue siendo la autoridad del proceso de reconstrucción y main continúa en
  la versión previa. Confirmar refs y CI antes de editar.
- `transformation/v5` conserva los checkpoints históricos. No reabrir bloques
  B0–B6 ni seguir el antiguo CREATION_PROGRESS por el mero hecho de iniciar
  otra conversación. Leer [README de transformación](docs/transformation/README.md),
  PROGRESS, ROADMAP/DECISIONS y [ARCHITECTURE](docs/transformation/ARCHITECTURE.md)
  según la solicitud.
- La rama `rollback/4.0.6-pre-v5` fija el código de recuperación; `src/` y docs
  legados no son autoridad para implementar funciones nuevas. Solo modificar
  4.0.6 si Alberto lo solicita explícitamente.
- Ante una solicitud ambigua, identificar la iniciativa por contexto.

## Reglas

1. Conservar la identidad visual, modelo canónico y operaciones transaccionales;
   relaciones opcionales, datos independientes por espacio, estado local.
2. Único usuario/desarrollador; no compatibilidad retroactiva automática.
   Conversión puntual del respaldo cuando proceda, nunca datos privados en Git,
   CI ni Pages. No inventar historial ni borrar carpetas de datos del usuario.
3. Ejecutar `npm run validate` (equivalente a `validate:v5`) y pruebas reales
   relevantes de navegador. Verificar la rama candidata antes de integrar.
   La publicación usa solo `dist-v5/` y verifica los hashes servidos.
4. Antes de cerrar o interrumpir un bloque, actualizar el avance, decisiones,
   criterios, pendientes, resultados y limitaciones. Guardar y comprobar el
   checkpoint remoto. No presentar la aceptación automatizada como física.
5. No forzar refs ni pisar cambios ajenos. Ante rollback conservar ambos
   almacenes, exportar primero y utilizar un nuevo commit o el artefacto estable;
   no borrar datos del sitio. Leer [B6_RELEASE.md](docs/transformation/B6_RELEASE.md).
6. No reabrir las extensiones avanzadas aplazadas sin solicitud explícita.
