# Seguimiento vivo · Backlog Quest 5.0

**Última actualización:** 28-12-2026 (zona America/Mexico_City).
**Rama autoritativa para continuar:** `transformation/v5`.
**Base funcional estable:** 4.0.6, `e9a49e9c44f000a3aa6c3e86f45f2f70adac89cb`.
**Versión objetivo:** app 5.0, el esquema nuevo aún por decidir en B1.
**Estado actual:** B0 cerrado; B1 listo para comenzar previa solicitud de Alberto.
No se ha iniciado ni implementado el nuevo runtime. Main sigue sirviendo la app 4.0.6.

## Resumen por fase

| Bloque                 | Estado    | Alcance                                                                        | Salida pendiente                                                                             |
| ---------------------- | --------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| B0 Producto            | Cerrado   | Inventario, problemas, decisiones, roadmap, aceptación, continuidad            | Ninguna; B1 es siguiente                                                                     |
| B1 Dominio y JSON      | Pendiente | Entidades, relaciones, estados, schema y ejemplos; Q01–06                      | DOMAIN_MODEL.md, DATA_SCHEMA.md y ejemplos sintéticos verificados; matriz de correspondencia |
| B2 UX y sistema visual | Pendiente | Flujos, navegación, prototipos y auditoría de componentes; Q07–08              | USER_FLOWS.md, DESIGN_SYSTEM.md, prototipos y criterios visuales                             |
| B3 Base nueva          | Pendiente | Fundación, store, comandos, UI, espacios, datos, offline; Q09                  | ARCHITECTURE.md, primera sección vertical, CI e import/export nuevo                          |
| B4 Núcleo              | Pendiente | Biblioteca, relaciones/catálogos, ejecuciones, historial                       | AC de creación y relaciones aprobados, operaciones en lote                                   |
| B5 Planificación       | Pendiente | Lista, asignación, rotación, agenda, Inicio; Q10                               | AC de planificación/ranking, regresión y extensiones resueltas                               |
| B6 Corte               | Pendiente | último respaldo, conversión puntual, aceptación/publicación y rollback; Q11–12 | Informe privado, evidencia CI/navegador, versión publicada y aceptación física               |

## B0 — subtareas

| Tarea                       | Estado | Evidencia                                                                                                 |
| --------------------------- | ------ | --------------------------------------------------------------------------------------------------------- |
| B0.01 Baseline y contexto   | Hecha  | main 4.0.6 y documentos/código inspeccionados; branch nueva no sustituye app                              |
| B0.02 Inventario            | Hecha  | 68 capacidades F01–F68, siete vistas y las 16 entradas de configuración; disposiciones y alcance          |
| B0.03 Auditoría             | Hecha  | 16 hallazgos H-01–H-16; respaldo v5 actual de referencia validado mediante round-trip, privado intacto    |
| B0.04 Producto y decisiones | Hecha  | PRODUCT.md, DECISIONS.md; acuerdos D01–D06, direcciones D07–D15, Q01–Q12                                  |
| B0.05 Continuidad           | Hecha  | ROADMAP, ACCEPTANCE (30 casos AC), README transformation y router raíz                                    |
| B0.06 Cierre                | Hecha  | Formato, enlaces e IDs verificados; npm run validate de la base aprobada; commit documental de checkpoint |

### Criterio de salida B0

No se requieren pantallas ni código nuevo: la salida es entender qué hay, qué perseguimos,
qué se reconstruye y cómo se verifica. Las pruebas automáticas y el despliegue de 4.0.6
son evidencia histórica de la base, no de 5.0. Los AC quedan pendientes de sus bloques.
Se confirma la clasificación de funciones, no el diseño de cada campo del JSON. Extensiones
deben resolverse antes del corte y no existen aún decisiones sobre datos personales
de identidad física o compatibilidades ambiguas.

### Siguiente tarea exacta (B1 pendiente)

**B1.01 — Definir el lenguaje canónico y la matriz de entidades/relaciones.**

1. Traer la rama autoritativa y comprobar `git status`, leer README, PROGRESS,
   PRODUCT (modelo conceptual), H-01–H-08 y H-11, D01–D15 y Q01–Q06, y
   casos AC-01–16/26–27.
2. Crear `docs/transformation/DOMAIN_MODEL.md` con definiciones vivas, ejemplos de
   gaming, lectura, aprendizaje/proyectos y genérico, distintos recursos y entornos.
   Derivar identidad, cardinalidades, opcionalidad y autoridad de cada hecho.
3. Continuar B1.02–B1.07 en orden, resolver casos de catálogo/ejecución/lista,
   formalizar esquema y ejemplos, fichas de invariantes y matriz de conversión.
   No implementar runtime ni sustituir main; si surge una ambigüedad de producto,
   presentar opciones concretas a Alberto y registrar la resolución.
4. Al cerrar B1, actualizar todos los documentos afectados, PROGRESS y decisión de
   esquema, registrar verificación, commit y comprobación de la rama remota.
   La próxima orden «avanza» después de B1 será B2.01, no otro B1.

## Riesgos y pendientes transversales

- Q11: no asumir que equipos que comparten modelo/nombre son el mismo físico o que
  un dispositivo va a venderse. Confirmar último respaldo previo a conversión; no
  mezclar historial de máquinas distintas. Los casos de recorrido sin fechas o
  progreso desconocido deben conservar ausencia, no inventar valores.
- Q07/F Ext.: confirmar alcance y preservar hechos/configuración útil aunque se posponga
  presentación. Q12: la aceptación en el móvil normalmente requiere main; no prometer una
  preview que no existe. Elegir estrategia segura de revisión/corte y rollback.
- Pruebas físicas de 4.0.6 aún pendientes; no trasladar su estado a 5.0 ni basarse en
  ellas para aceptar la reconstrucción. No hay datos privados en este paquete ni se alteraron.
- Acuerdos de no compatibilidad: no migrar automáticamente. El formato vigente solo
  en runtime nuevo. Cualquier conversión real ocurre en B6, copia fuera del repositorio.

## Registro y protocolo de checkpoint

Por cada bloque/tarea interrumpida registrar:

- fecha local, rama y HEAD/base consultada (el commit del checkpoint se verifica desde git);
- tareas IDs completadas, en progreso, bloqueadas y pendientes, archivos y decisiones
  actualizados; si la tarea cambió, motivo y nuevo ID/criterio;
- comandos/resultados, CI, navegador/visual, datos sintéticos y evidencia, limitaciones,
  aceptación física pendiente y errores conocidos (sin datos privados);
- próxima tarea exacta en ROADMAP y recursos a leer, preguntas que necesitan respuesta;
- estado del árbol y confirmación de subida remota; no dejar el único avance en chat.

No editar un bloque cerrado sin anotar reapertura; no declarar verificado sin comprobar.
No promover runtime nuevo a main por cerrar una etapa. Mantener la primera copia del
paquete en main como punto de descubrimiento; en adelante PROGRESS de
`transformation/v5` es autoridad y main solo se actualiza por mantenimiento de 4.0.6
o para el corte acordado.

### Validación y checkpoint B0

- Inventario reconciliado: 68 capacidades (17 conservar, 40 rediseñar, 9 fusionar,
  2 retirar); 54 de corte, 12 extensiones por decidir, 2 mecanismos fuera. 16 hallazgos,
  30 criterios AC (todos pendientes para 5.0) y 43 tareas B0–B6 (6 B0 cerradas,
  37 pendientes). Ocho documentos de transformación; enlaces Markdown locales e IDs
  consecutivos de capacidades/hallazgos/casos/cuestionamientos comprobados.
- `npm run validate` aprobado en la base 4.0.6: formato, lint, texto, 278/278 tests
  (59 archivos), arquitectura, TypeScript, build y PWA/check:pages; asset de entrada
  `assets/index-CJ52UtD0.js` coincide con el de la publicación 4.0.6.
- Auditoría privada local v5 de referencia: formato e integridad y round-trip exacto;
  el archivo original no se modificó. Cero cambios del runtime, JSON de ejemplo,
  dependencias, claves de storage, versión o configuración de despliegue. No se
  realizaron pruebas nuevas en navegador físico; son de implementación futura.
- Checkpoint documental: commit que contiene esta revisión de PROGRESS, accesible
  en `transformation/v5`; la primera copia de docs y AGENTS se deja también en main
  para redescubrir la rama. Confirmar publicación leyendo el ref remoto, nunca por
  el estado de este texto aislado. No se publica 5.0; 4.0.6 sigue operativa.
- Siguiente bloque: **B1.01**, no iniciar implementación antes de B1/B2.
