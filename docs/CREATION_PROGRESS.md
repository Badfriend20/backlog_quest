# Seguimiento de la refactorización de creación

**Rama:** `refactor/creation-domain`. **Base:** `ea8094e7` en main.
Este trabajo es una excepción a la integración inmediata descrita en CONTEXT: se conserva una
rama independiente hasta que exista un incremento funcional completo y datos protegidos,
no se despliega un dominio a medio conectar. No es un fork permanente.

| Bloque                                  | Estado              | Alcance                                                                                                       |
| --------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1. Modelo y relaciones                  | Núcleo implementado | Modelo canónico, comandos, proyecciones, invariantes, diagnóstico de transición                               |
| 2. Creación de actividades y relaciones | Siguiente           | Definir frontera persistente, altas contextualizadas y borrador transaccional; integrar operaciones de modelo |
| 3. Partidas y misiones                  | Pendiente           | Nueva/continuar/registrar, proyecciones y planificación en UI; retirar duplicación                            |
| 4. Espacios                             | Pendiente           | Inicio limpio, catálogos selectivos, duplicación intencional, vocabulario                                     |
| 5. Verificación y corte                 | Pendiente           | Conversión puntual, regresión completa, pruebas móvil/escritorio, import/export, main y Pages                 |

## Evidencia de bloque 1

- Contrato y decisiones: [CREATION_DOMAIN_MODEL](CREATION_DOMAIN_MODEL.md).
- Núcleo: `model.ts`, `catalog.ts`, `journeys.ts`, `rules.ts`, `projections.ts`,
  `integrity.ts`; pruebas de comportamiento y coherencia junto a ellos.
- Pruebas nuevas: actividad mínima, accesos múltiples, ámbito completo o contenido,
  compatibilidad, identidad, historial, planificación, retiro y restauración, cambios de
  contexto, sesiones, orden e intención; diagnóstico de ejemplos y contradicciones.
- AC01, AC03, AC05–AC09, AC12 y AC15 tienen cobertura de reglas parcial o directa en dominio,
  no aprobación de UI. AC02, AC04, AC10/11, AC13/14 y AC16 requieren los bloques siguientes.
- No se ha convertido ni alterado un respaldo personal; los seis ejemplos se leen en pruebas.
- Ausencia de vínculo real no debe provocar un registro ficticio ni bloquear por defecto.

## Cómo retomar el bloque 2

1. Leer CONTEXT, ADR 0004, los documentos de creación y este seguimiento.
2. Abrir esta rama y validar base/tests. No partir de main e ignorar el núcleo nuevo.
3. Inventariar el envelope de espacios y preferencias, el contrato de import/export y los
   consumidores actuales; delimitar reemplazo, mapeo puntual y eliminación de tipos antiguos.
4. Implementar las altas y edición de catálogos sobre el dominio nuevo, con borrador
   padre/hijos y commit único. Acceso y recurso opcionales; selectores con alta inline.
   Definir fronteras de UI/persistencia y evitar un puente permanente con el modelo antiguo.
5. Usar componentes existentes, estados vacíos reales y etiquetas del perfil. Probar:
   nombre -> guardar, dos accesos, crear un canal/recurso que falta, cancelar una alta,
   añadir contenido desde el detalle y volver sin perder contexto.
6. Mantener las pruebas de dominio y documentar cada decisión. Probar incremento funcional
   y transición de datos antes de publicar. Si el bloque 2 aún necesita el 3 para eliminar
   duplicación productiva, conservar la rama y explicar qué falta.

**Revisar ahora:** validar que el usuario quiere considerar los accesos, contenidos y recursos
opcionales al catalogar y al iniciar; que una transferencia confirmada conserva la partida,
y que el cierre del contenido no equivale automáticamente al cierre del juego. Estas son
decisiones ya adoptadas en el núcleo, reversibles durante refinamiento si un escenario real
muestra una mejor alternativa. La estética no cambia.
