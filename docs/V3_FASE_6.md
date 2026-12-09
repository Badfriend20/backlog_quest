# Fase 6 — Personalización e historial

## Cierre

- Rama: `v3-renovacion`.
- Implementación auditada: `d3828e1525392aa47be63385df7234dd70d46c35`.
- [CI técnico](https://github.com/Badfriend20/backlog_quest/actions/runs/48133813591): 193/193 pruebas, 45 archivos, compilación, arquitectura, texto, ESLint y Prettier correctos.
- [CI Chromium](https://github.com/Badfriend20/backlog_quest/actions/runs/48133813490): regresión general y flujos de fases 4, 5 y 6 aprobados, seis perfiles.
- No se fusiona ni publica esta rama. El esquema de respaldo permanece en 2 con extensiones opcionales.

## Implementación y decisiones

- Colecciones inteligentes: nombre único, identificador propio, filtros guardados y reaplicación dinámica. Renombrar, actualizar y eliminar no modifica ni duplica actividades.
- Historial: filtros por actividad, resultado, canal y recurso históricos y fechas inclusivas (fin o inicio si no hay fin); agrupación mensual/anual, detalle de recorrido y acceso a actividad. Las tarjetas móviles y tabla desplazable conservan el contexto.
- Estadísticas: cierre con fecha, terminación exitosa según estado y repetición según número de recorrido superior a uno. Comparativas por recurso con identificador histórico cuando existe y nombre como alternativa. Los minutos de sesiones reales se filtran por actividad, fecha y privacidad: no se atribuyen artificialmente a canales, recursos o recorridos. No se mezclan con la carga estimada del calendario.
- CSV: filas correspondientes a filtros activos, UTF-8 con BOM, CRLF, escapado de comillas, protección de celdas con fórmulas y visibilidad de privadas únicamente mediante selección expresa.
- Configuración: búsqueda por términos y palabras clave sin distinción de acentos, navegación a categoría y opción correspondiente.
- Temas: cuatro presets originales y modo automático que sigue el sistema; paleta de trabajo y varias paletas guardadas independientes, aplicación, renombrado, duplicación y eliminación. Importación/exportación JSON identificada y versionada, validación de colores, tamaño y formato, advertencia de contraste y confirmación expresa al guardar una paleta de contraste insuficiente; no se sobrescriben temas por coincidencia de nombre.
- Presentación: densidad existente, tamaño de texto al 100%, 110% o 120% y movimiento reducido compatible con preferencias del sistema. Persistencia en JSON y normalización de respaldos anteriores.
- Vocabulario: creación, edición, etiquetas de relaciones, estados, singular/plural, placeholders y vistas de historial adaptados; prueba de creación con los seis perfiles y conservación de identificadores existentes. Se mantiene lenguaje neutral donde es compartido.

## Comprobaciones

La aceptación de fase 6 verifica colecciones tras recarga, actualización y borrado sin duplicar registros, historial filtrado y detalle, CSV con privacidad y escape de fórmulas, tema automático en vivo, gestión de temas, importación con colisión de nombre, tamaño de texto y movimiento tras recarga y creación con los seis perfiles. Se revisaron capturas de escritorio y se corrigió la legibilidad de columnas del historial. El CI definitivo solo verifica, no modifica archivos.

## Límites y continuidad

La revisión exhaustiva transversal de accesibilidad, vocabulario y diseño en todos los tamaños, Android físico/PWA instalada, auditoría de respaldos privados con el código definitivo y regresión integral permanecen en fase 7. Las tareas funcionales de fase 8 permanecen en su checklist; deben finalizar antes de la regresión integral definitiva. No comenzar nuevas fases sin autorización.
