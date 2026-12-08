# Backlog Quest 3.0 — renovación incremental

Rama independiente. Mantener el esquema 2 y los IDs históricos; los canales pueden añadir `compatibleResourceIds`. Ausencia del campo equivale a sin restricciones (compatibilidad con respaldos previos); `[]` significa ningún recurso compatible. La compatibilidad limita nuevas selecciones, no modifica el historial. La edición de catálogos fusiona relaciones por unión; un canal sin restricciones mantiene esa política al fusionarse.

## Alcance pendiente de verificación

- [x] Fase 0: rama de trabajo y documentación inicial.
- [ ] Fase 1: compatibilidad, validación y recuperación (implementación inicial; pruebas pendientes).
- [ ] Fase 2: sistema visual y componentes.
- [ ] Fase 3: navegación y overlays.
- [ ] Fase 4: inicio, colección, detalle y misiones.
- [ ] Fase 5: lista, recursos y planificación.
- [ ] Fase 6: historial, configuración y vocabulario.
- [ ] Fase 7: PWA, accesibilidad y regresión multidispositivo.
- [ ] Fase 8: evaluar espacios independientes, objetivos, campos personalizados y sesiones reales.

Los datos personales utilizados como referencia no se incorporan al repositorio. Validar con ejemplos sintéticos y respaldos privados localmente.
