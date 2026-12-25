# Datos y persistencia

El contrato vigente en la rama de refactorización de creación es
[CREATION_FINAL_SCHEMA](CREATION_FINAL_SCHEMA.md). No confundirlo con el formato
anterior desplegado. Las versiones v1–v4 no se leen ni migran automáticamente; el espacio
nuevo inicia vacío y los datos existentes se convierten una vez, por fuera de la app,
con el JSON que aporte Alberto. La [ADR 0004](adr/0004-evolucion-sin-compatibilidad-retroactiva.md)
establece esta decisión.

La UI usa `BacklogStorage`; no administra directamente las claves del documento.
Las escrituras completas, exportaciones e importaciones pasan por `spaceDocument.ts`.
Para aislamiento y comportamiento de los espacios consultar
[CREATION_WORKSPACE_FLOW](CREATION_WORKSPACE_FLOW.md). Para verificar el estado del corte,
[CREATION_PROGRESS](CREATION_PROGRESS.md).

Los ejemplos públicos contienen únicamente datos ficticios. Regenerarlos con
`npm run generate:examples`; validar con `npm run validate`.
No comprometer respaldos personales ni derivados privados al repositorio.
