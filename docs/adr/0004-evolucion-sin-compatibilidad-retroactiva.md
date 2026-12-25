# Evolución del producto sin obligación de compatibilidad retroactiva

**Estado: aceptado · 24-12-2026. Ratificado y ampliado · 25-12-2026.**

## Contexto

Backlog Quest es una aplicación personal, con un único usuario y un único agente desarrollador
por el momento. Alberto indicó explícitamente que no necesita mantener backwards compatibility:
si durante el refinamiento aparece una alternativa mejor, se debe poder adoptarla. No hay
integraciones de terceros declaradas que obliguen a congelar el contrato actual.

La auditoría de creación detectó restricciones del modelo y duplicación de relaciones que
dificultan tanto la experiencia como el mantenimiento. No recalcular el diagnóstico para
justificar la estructura existente; reconsiderar la estructura a partir de las intenciones,
reglas del dominio y funcionalidades que el producto necesita.

## Decisión

- **La mejor solución sostenible prevalece sobre la compatibilidad retroactiva.** Los modelos,
  nombres de campos, esquemas JSON, tipos, APIs internas, almacenamiento local, componentes,
  funciones y pruebas pueden reemplazarse o eliminarse si la solución resultante es más clara.
- El contrato vigente describe el código desplegado, no un conjunto de límites del diseño
  futuro. Se permite introducir una nueva versión de esquema, modificar claves históricas,
  cambiar relaciones y eliminar capa de adaptación o aliases que no aporten valor.
- Preferir una sola implementación y una fuente de verdad por concepto. No agregar un
  adaptador permanente, un feature flag de legado, una doble escritura, otro normalizador
  acumulativo ni una UI duplicada solo para que siga funcionando la versión anterior.
- Las pruebas deben exigir el comportamiento funcional deseado y las invariantes vigentes.
  No mantener asserts de nombres, estructuras o comportamientos accidentales por nostalgia;
  actualizar o sustituir esas pruebas cuando cambia el contrato.
- Documentar una decisión significativa con el problema que resuelve, alternativas relevantes
  y sus efectos. No pedir permiso simplemente por romper un contrato obsoleto: la elección
  técnica está delegada. Consultar cambios de significado del producto que requieran una
  preferencia del usuario, especialmente si se perdería información o una capacidad útil.

## Preservar información no significa preservar formatos

Esta decisión no autoriza borrar los datos personales de Alberto sin su conocimiento. En un
cambio de persistencia, conservar un respaldo del estado actual antes de tocarlo, convertir los
datos que siguen teniendo significado al nuevo formato y validar relaciones/resultados, incluyendo
espacios independientes. Se puede usar un conversor puntual, reconstruir datos derivados o
regenerar fixtures y ejemplos. Si la conversión es ambigua, señalar específicamente los casos;
no inventarlos ni eliminar información silenciosamente. El usuario no debería necesitar editar
un JSON para utilizar la nueva versión.

No se exige que respaldos históricos sigan siendo importables indefinidamente ni que una
versión anterior pueda abrir un respaldo nuevo. Si basta un conversor de transición para los
datos reales actuales, mantener esa ruta separada del modelo definitivo; retirar el código de
legado cuando deje de ser necesario. Para cambios de identificadores, remapear todas las
referencias de la información que deba permanecer, no mantener claves incompatibles solo por
su nombre.

## Corte sin migración automática (ratificación 25-12-2026)

Alberto confirma que puede proporcionar el último JSON/exportación de sus datos para que el
agente lo adapte. No es necesario que la aplicación reconozca, migre automáticamente ni
mantenga importadores de esquemas anteriores. Tampoco es obligatorio conservar sus versiones
de esquema, claves de almacenamiento, nombres o identificadores técnicos.

- Diseñar y validar primero el modelo definitivo desde un espacio vacío. Retirar los lectores,
  escritores, normalizadores y adaptadores de legado que solo existían para migración automática.
- Obtener de Alberto su último JSON autorizado antes del corte de datos personales. Adaptarlo
  **fuera del runtime**, mediante conversión puntual o transformación específica del archivo;
  conservar el original, comprobar hechos necesarios y entregar un JSON nuevo importable.
- Un arranque limpio y la importación explícita del respaldo convertido son válidos; usar nuevas
  claves de almacenamiento si simplifican el diseño. No sobrescribir/borrar el respaldo anterior
  ni inventar información ausente. La conversión de otros respaldos o espacios se realiza solo
  si el usuario los proporciona y requiere conservar sus hechos.
- Validar los ejemplos y las pruebas con el esquema definitivo, no exigir que sigan pasando
  entradas antiguas. La prueba de conversión puntual queda separada de las pruebas del runtime.
  No bloquear el desarrollo del modelo nuevo por falta del JSON real; sí reservar su conversión
  y comprobación para el momento de la entrega de datos.

## Consecuencias para el refinamiento

Mantener el lenguaje visual aprobado y las capacidades funcionales que sí utiliza el usuario.
Revisar la necesidad de cada entidad antes de construir pantallas: si una misión puede ser una
vista de una ejecución activa, evitar guardar los mismos vínculos en dos registros; si lo que
se necesita es programación independiente, una entidad de planificación puede referenciar la
ejecución sin repetir sus atributos. Se favorece cambiar el modelo antes que esconder
inconsistencias con UX adicional.

Las referencias a `schemaVersion: 2` en documentos del estado actual no son políticas de
compatibilidad. [Plan de creación](../CREATION_UX_ROADMAP.md) contiene las alternativas de
simplificación y pasos de validación.
