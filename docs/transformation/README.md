# Transformación de Backlog Quest · 5.0 (publicado)

**Inicio:** 28-12-2026. **Versión de producción de referencia:** 4.0.6.
**Rama del proceso de reconstrucción:** `transformation/v5`.
Tras el corte autorizado B6.06 la fuente de mantenimiento es `main`; consultar PROGRESS para comprobar si ya se completó la publicación.
5.0.0 publicada con esquema v6 el 29-12-2026; CI y verificación pública aprobadas. Véase [B6_RELEASE.md](B6_RELEASE.md). 4.0.6 permanece como referencia de recuperación.

## Retomar en cualquier conversación

1. Leer `AGENTS.md` en la raíz. Tras el cierre de B6.06, partir de main vigente; transformation/v5 conserva la reconstrucción histórica. No seguir el plan histórico 3.0/4.0.
2. Leer [PROGRESS.md](PROGRESS.md): checkpoint, bloque activo, última tarea terminada,
   siguiente tarea exacta, decisiones pendientes y validaciones. Comprobar git status y
   que coincidan el árbol local y la rama remota antes de editar.
3. Leer solamente las secciones aplicables de [ROADMAP.md](ROADMAP.md),
   [DECISIONS.md](DECISIONS.md) y los documentos que indique la tarea. No reabrir fases
   cerradas por el mero hecho de que la conversación sea nueva.
4. Cuando Alberto diga «avanza», ejecutar el siguiente bloque pendiente de la hoja de
   ruta, no una tarea arbitraria ni toda la reconstrucción de una sola vez.
5. Al terminar cada bloque (o si se interrumpe), actualizar PROGRESS, registrar
   evidencia y qué falta; persistir los documentos y cambios validados en la rama
   de transformación. No declarar terminado algo no verificado. Informar a Alberto.

## Documentos y precedencia

| Documento                                          | Función                                                                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [PRODUCT.md](PRODUCT.md)                           | Propósito, usuarios, flujos, principios y alcance de producto                              |
| [CAPABILITY_INVENTORY.md](CAPABILITY_INVENTORY.md) | Inventario trazable: conservar, rediseñar, fusionar o retirar; prioridad y bloque          |
| [FINDINGS.md](FINDINGS.md)                         | Problemas constatados y lecciones obligatorias                                             |
| [DECISIONS.md](DECISIONS.md)                       | Decisiones de producto vigentes y asuntos por resolver; distinguir aprobación de hipótesis |
| [ACCEPTANCE.md](ACCEPTANCE.md)                     | Casos de aceptación centrados en uso real y matriz de evidencia                            |
| [ROADMAP.md](ROADMAP.md)                           | Bloques 0–6, tareas, dependencias y criterios de salida                                    |
| [PROGRESS.md](PROGRESS.md)                         | Registro vivo, checkpoint y siguiente tarea accionable                                     |

Documentos nuevos de B1, fuente autoritativa de dominio y datos:

| Documento                                             | Función                                                                                   |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [DOMAIN_MODEL.md](DOMAIN_MODEL.md)                    | Lenguaje, identidad, estados, reglas, perfiles y operaciones                              |
| [DATA_SCHEMA.md](DATA_SCHEMA.md)                      | Contrato JSON v6, opcionalidad, portabilidad y campos                                     |
| [COMMANDS.md](COMMANDS.md)                            | Comandos, garantías transaccionales, errores e invariantes                                |
| [CONVERSION_MAP.md](CONVERSION_MAP.md)                | Mapa conceptual v5→v6, no migrador                                                        |
| [space-v6.schema.json](contract/space-v6.schema.json) | Esquema verificable, 11 ejemplos sintéticos en contract/examples                          |
| [verify_contract.py](contract/verify_contract.py)     | Comprobación estructural y semántica de ejemplos y contraejemplos (Python 3 + jsonschema) |

Documentos nuevos de B2, fuente del diseño de UI:

| Documento                                              | Función                                                                 |
| ------------------------------------------------------ | ----------------------------------------------------------------------- |
| [VISUAL_AUDIT.md](VISUAL_AUDIT.md)                     | Inventario de UI y componentes a reutilizar/adaptar/reemplazar          |
| [USER_FLOWS.md](USER_FLOWS.md)                         | Arquitectura, perfiles, flujos UX-01–07 y 12 extensiones                |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)                   | Tokens, composición, componentes, estado y criterios QA                 |
| [prototype/index.html](prototype/index.html)           | Prototipo autónomo con datos ficticios (descargar y abrir localmente)   |
| [prototype/VERIFICATION.md](prototype/VERIFICATION.md) | Escenarios verificados, comandos, límites y gate de navegador pendiente |

En B3: [ARCHITECTURE.md](ARCHITECTURE.md), runtime nuevo bajo `v5/`; ejecutar
`npm run dev:v5` y `npm run validate:v5`. Gate navegador/aceptación según PROGRESS.

En B4: [B4_CORE.md](B4_CORE.md), implementación funcional, decisiones de catálogo,
pruebas y pendientes exactos de cierre. Consultar PROGRESS para checkpoint vigente.

En B5: [B5_PLANNING.md](B5_PLANNING.md), fórmula de recomendación, operaciones, agenda y evidencia local/CI.

En B6: [B6_CONVERSION.md](B6_CONVERSION.md), reconciliación inicial y conversor puntual;
consultar PROGRESS para estado/decisiones y condiciones de corte.

Los documentos existentes en `docs/`, las pruebas y el código de 4.0.6 son evidencia
del producto precedente, no requisitos de compatibilidad. En caso de discrepancia por
evolución, manda la decisión más reciente documentada en transformación. Las necesidades
expresadas explícitamente por Alberto prevalecen sobre cualquier propuesta.

**Privacidad:** no versionar respaldos reales, títulos, relaciones personales, capturas ni rutas
del workspace. Solo ejemplos ficticios y resultados agregados de auditoría. Los archivos
privados siguen siendo input local para conversiones puntuales, nunca parte de la app.

Cierre técnico B6.01: [B6_RECONCILIATION.md](B6_RECONCILIATION.md), matriz F01–F68,
evidencia reproducible y límites. Para continuar, PROGRESS y B6.04;
no confundir conciliación técnica con aceptación física/publicación.

Gate B6.04: [B6_GATE.md](B6_GATE.md), matriz de los 30 AC, mediciones, pruebas de actualización/privacidad y límites de aceptación física.

Preparación B6.05: [B6_RELEASE.md](B6_RELEASE.md), build candidato, protección de
almacenes y procedimiento de corte/rollback. No implica autorización de publicación.

Cierre técnico y publicación B6.06: [PROGRESS.md](PROGRESS.md) y [B6_RELEASE.md](B6_RELEASE.md). No reabrir la transformación por un chat nuevo.
