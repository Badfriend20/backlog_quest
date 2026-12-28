# Guía de continuidad de Backlog Quest

## Elegir correctamente el trabajo

- Petición de mantener/corregir producción 4.0.6: partir de main actualizado, leer
  [CONTEXT.md](CONTEXT.md) y los docs vigentes de esa app. Mantener su funcionamiento.
- Petición de reconstrucción, 5.0, vNext, transformación, bloques 0–6 o «avanza» de
  esa iniciativa: la rama remota **transformation/v5** es la única fuente de verdad
  del avance. Traer y comprobar esa rama (no pisar cambios locales ni forzar refs),
  leer [docs/transformation/README.md](docs/transformation/README.md) y
  [docs/transformation/PROGRESS.md](docs/transformation/PROGRESS.md) **de esa rama**,
  después los documentos que indiquen. La copia inicial de main no refleja
  necesariamente el último checkpoint. No seguir CREATION_PROGRESS como plan de 5.0.
- Si «avanza» es ambiguo entre mantenimiento y transformación, identificar la
  iniciativa por contexto o preguntar; no iniciar otro proyecto por inferencia.

## Reglas de la transformación

1. Una sola fase por solicitud de avance según ROADMAP y PROGRESS, salvo autorización
   de modificar el alcance; no iniciar código nuevo antes de cerrar B1 y B2.
2. Docs anteriores son evidencia útil para inventario y regresión, no restricciones de
   diseño. Único usuario/desarrollador; no compatibilidad retroactiva automática;
   conversión puntual del último respaldo, sin datos privados en repo ni CI.
3. Conservar la identidad visual y capacidades de valor, no arquitectura antigua.
   La nueva app tiene modelo canónico, relaciones opcionales, datos por espacio y
   operaciones transaccionales. Leer DECISIONS, distinguir confirmadas de propuestas.
4. Mantener main estable hasta B6 y el corte acordado. Validar en la rama de trabajo,
   no publicar build parcial. Mantener solo la documentación inicial de descubrimiento
   en main; después los checkpoints vivos se registran en transformation/v5.
5. **Antes de cerrar o interrumpir cualquier tarea/bloque:** actualizar PROGRESS,
   ROADMAP/DECISIONS/ACCEPTANCE y otros docs afectados; indicar qué se terminó, qué
   queda, limitaciones, evidencia, siguiente tarea exacta. Guardar y comprobar el
   checkpoint remoto. Si no se puede subir, comunicar bloqueo y no fingir persistencia.
6. No presentar aprobación automatizada como prueba física. No marcar AC de la nueva
   app aprobados por haber pasado pruebas de la anterior. Informar cambios de alcance,
   decisiones nuevas, problemas y aceptación pendiente al usuario.

## Runtime nuevo (B3)

Leer [ARCHITECTURE](docs/transformation/ARCHITECTURE.md). Trabajar en `v5/src/`,
contrato canónico en `docs/transformation/contract/`, ejecutar `npm run validate:v5`.
No editar `src/` para la reconstrucción. No dar por cerrado el gate de navegador
por pruebas de contrato o build.
