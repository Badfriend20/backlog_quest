# Fase 7 — PWA, accesibilidad y validación integral

Rama: `v3-renovacion`. Sin publicación ni merge a producción.

## Alcance implementado

- Privacidad: Inicio oculta misiones, métricas y bitácora asociadas a registros privados; referencias a dependencias se presentan sin revelar títulos privados. La búsqueda global usa vocabulario del perfil. Los filtros de lista, colección e historial conservan la posibilidad de mostrar privados de manera expresa. Los respaldos JSON completos incluyen todos los datos y no constituyen exportaciones anonimizadas.
- Modales: aislamiento con inert, contención/restauración de foco, Escape y Back, bloqueo de desplazamiento de fondo, navegación de pestañas con flechas, Home y End. Los formularios con cambios pendientes y los errores de persistencia solicitan confirmación de salida cuando el navegador lo permite.
- PWA: manifest e iconos en precaché, actualización manual sin cerrar formularios ni ignorar errores de almacenamiento; safe areas superior, inferior y laterales. Avisos sin partir la palabra Deshacer.
- Rendimiento: paginación de 60 registros en lista e historial; CSV sigue incluyendo todas las filas filtradas. Índice de actividades y deuda de rotación calculada una vez por recurso; agrupación de historial sin copiar el grupo por cada elemento.

## Auditoría local de respaldos privados

Ejecutada en el entorno local, usando el migrador compilado de la rama en el corte `29dcf0e` (sin modificación posterior del migrador). No se publicaron datos, títulos, notas ni identificadores.

Ambos archivos: 124 actividades, 159 modalidades, 127 contenidos, 47 recorridos, 10 misiones, 124 entradas de lista, 37 eventos. Identificadores y orden conservados; datos del historial cerrado conservados; round-trip idempotente. Cero errores de integridad y seis advertencias heredadas. Auditoría repetida con el migrador de fase 8 sobre los respaldos del 23 de octubre y 8 de diciembre: cero errores y ninguna advertencia nueva. Ver resultados agregados y corte exacto en [V3_FASE_8.md](V3_FASE_8.md).

## Evidencia de volumen y revisión visual

El escenario sintético de 1000 actividades, 2000 modalidades y 3000 recorridos pasó en [ejecución de navegador](https://github.com/Badfriend20/backlog_quest/actions/runs/48148481868), aunque ese job aún tenía un fallo independiente de PWA. Tiempos de esa ejecución en CI Chromium: carga inicial 582 ms, búsqueda 34 ms, navegación a lista 450 ms, navegación a historial 310 ms. Son mediciones puntuales, no un benchmark comparativo ni tiempos garantizados en teléfono. El CSV incluyó 3000 filas de datos.

Se inspeccionaron 28 capturas de siete vistas a 360, 390, 768 y 1280 píxeles de ancho, con los cuatro temas, gaming, genérico y lectura. Axe-core reportó contraste insuficiente en números de posición; se corrigió el token de texto. La regresión incluye modal anidado y comprobación de desbordamiento horizontal. El corte de implementación `a1cefc3` aprobó [CI técnico](https://github.com/Badfriend20/backlog_quest/actions/runs/48150060572) y [CI Chromium](https://github.com/Badfriend20/backlog_quest/actions/runs/48150060541). Resultados: 194/194 pruebas en 46 archivos; 29 escaneos axe sin infracciones detectadas, 28 vistas sin desbordamiento horizontal; regresión de fases 4–6 y actualización efectiva de service worker, protección de borradores, persistencia offline y protección ante respaldo corrupto aprobadas. El último escenario de volumen registró 464 ms de carga, 24 ms de búsqueda, 335 ms de lista y 233 ms de historial. Se mantiene pendiente la revisión manual exhaustiva de objetivos táctiles, zoom, TalkBack, instalación y almacenamiento denegado/lleno en Android físico. Axe no certifica por sí solo conformidad WCAG completa.

## Guion manual Android físico y PWA instalada (pendiente)

El usuario prueba la aplicación publicada en Pages. Para acciones destructivas, cuota/denegación y recuperación, usar un origen de prueba separado y no importar datos personales hasta verificar recuperación. Empezar con un ejemplo sintético y exportar un respaldo antes de realizar acciones destructivas. Registrar dispositivo, versión Android/Chrome, ancho/orientación, resultado observado y evidencia sin datos privados.

1. Instalar desde Chrome, abrir desde launcher y verificar icono, pantalla inicial, modo standalone, safe areas y navegación inferior. Cerrar y reabrir; comprobar estado persistido.
2. Cambiar entre las siete vistas; probar Back desde detalle, desde dos modales anidados, desde menú Más y desde formularios limpios y sucios. Rechazar y aceptar confirmación de descarte. Confirmar retorno de foco y que no se cierre la app prematuramente.
3. Abrir teclado al editar, cambiar a paisaje y volver a retrato; comprobar scroll del formulario, botones visibles, campos accesibles y que no se pierda el borrador. Probar tamaño de texto 120% y zoom del navegador, contraste y TalkBack; verificar objetivos táctiles, foco visible y desplazamiento sin recortes.
4. Arrastrar una entrada no fijada de lista mediante manejador, mover por teclado/botones, verificar orden y Deshacer. Probar toast y los botones con texto completo.
5. Activar modo avión tras primera carga y volver a abrir; crear un registro sintético y modificarlo, recargar y verificar persistencia. Restablecer conexión sin duplicar registros.
6. Publicar un segundo build únicamente en el origen de prueba; comprobar aviso de actualización con formulario abierto y con datos guardados, confirmar actualización y comprobar que persisten los datos y que se puede abrir offline.
7. Simular almacenamiento lleno/denegado únicamente en entorno de prueba y comprobar aviso, exportación de cambios, recuperación del respaldo y que la actualización no descarte cambios.

No sustituir esta prueba por emulación. El desarrollo de la renovación y la publicación ya terminaron; la aceptación física permanece pendiente y se registra por separado.
