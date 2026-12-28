# B2.06 · Prototipo de interacción y evidencia

## Cómo probar

Abrir [index.html](index.html) en un navegador local (archivo autónomo, CSS y JS
embebidos). En GitHub, descargar el archivo y abrirlo: la vista de código del
repositorio no ejecuta JavaScript. No requiere servidor ni red, no lee storage
de la aplicación, no importa datos ni persiste cambios. Recargar restablece datos
ficticios. No es Backlog Quest 5.0 funcionando ni un reemplazo de 4.0.6.

Recorridos sugeridos:

1. Biblioteca de prueba: abrir Nebulosa → Continuar → Cambiar contexto.
   Xbox App + Bazzite produce razón visible; elegir Steam + Bazzite o confirmar
   una excepción explícita para ese acceso cuando se conoce que funciona.
   Probar «Corregir dato» por separado y finalizar con crédito.
2. Selector de espacios → Espacio vacío → + Actividad → intentar crear sin
   nombre, corregir y empezar sin relaciones. Nuevo espacio permite perfil
   y capacidades iniciales; lectura/proyectos no se fuerzan a usar gaming.
3. Detalle de un juego → + Acceso → Crear plataforma; cancelar para descartar
   ambos, o guardar. Agregar contenido opcional sin repetir licencias.
4. Lista → Revisar → filtrar/ordenar, elegir todas las coincidencias, editar
   prioridad y contexto; volver sin alterar posición manual. Tocar el número
   fijado para abrir Orden, no un badge de estado.
5. Más → Catálogos → dispositivo: prioridad de uso y Administrar relaciones.
   Fusionar dos registros de Portátil A requiere confirmación de misma unidad;
   transferir/retirar preserva historial. En «Práctica en lote · 85» se crean
   exactamente 85 asignaciones ficticias y una ejecución histórica; transferir
   preferencias a Portátil nuevo y observar la historia intacta.
6. Más → Apariencia: Midnight/claro y texto grande. Probar grid/lista, título
   largo, teclas Tab/Escape, cancelar borrador y feedback/deshacer.

## Evidencia ejecutada

`node --test docs/transformation/prototype/verify.mjs` usa la dependencia
happy-dom ya incluida en el repo. Carga el HTML propio, dispara eventos DOM y
comprueba resultados; no usa respaldo real ni servicios externos.

- 11 escenarios de interacción: biblioteca y estructura de card, alta genérica
  desde vacío con feedback, nuevo proyecto/cancelar, alta contextual atómica,
  error de compatibilidad/segmento, excepción/continuidad/crédito, comenzar un
  plan sin duplicar ID, revisión/prioridad/pin, prioridad de dispositivo/fusión,
  transferencia de 85 asignaciones e historial preservado, lectura/tema/escala.
- 1 prueba agregada de contrastes y reglas CSS (32 pares: 16 por tema; 7
  comprobaciones estáticas de media queries/targets/safe-area/movimiento).
  Resultado total del runner: **13 pruebas aprobadas, 0 fallos** (incluye suite
  padre de los 11 escenarios). Comprobación sobre HTML/DOM, no layout.
- Contraste peor en pares comprobados de texto: claro muted/elevated 6.33:1
  (accent/elevated 5.02:1); sobre botón primary 6.63:1 oscuro y 6.97:1 claro;
  peor límite de control 3.22:1 oscuro. Badges sobre mezcla 10%: mínimo 6.85:1
  oscuro y 5.17:1 claro. Todos los pares definidos cumplen sus umbrales.
- Revisión estática de breakpoint (340, 760, 1024), columnas flexibles,
  target 44 px declarado, footer, focus, safe area y reduced motion.

## Matriz de verificación visual a ejecutar antes de cerrar B3.03/B3.06

La ejecución de Chromium local falló: el lanzador existe pero el binario
`/usr/lib/chromium/chromium` no está instalado; el caché de Playwright tampoco
contiene navegador. Se conserva un runner reproducible, no se declara capturas
o geometría aprobadas. No publicar un sitio externo para saltar la restricción
de main. En entorno con Playwright + Chromium disponibles:

`node --test docs/transformation/prototype/verify-browser.mjs`

Opcional: CHROMIUM_PATH a binario real; BQ_SCREENSHOTS a carpeta de salida de
capturas propias. El script intenta comprobar desbordamiento, altura de botones,
markup, JavaScript y capturar seis estados por viewport. Inspeccionar capturas
y corregir cualquier discrepancia antes de aceptar visualmente. Script preparado,
**no ejecutado exitosamente**. Cotejar también focus trap/teclado/Back, escalas
0.75–2 y lector de pantalla; el prototipo solo simula la escala 125%.

| Viewport | Composición prevista                                         | Evidencia de layout |
| -------- | ------------------------------------------------------------ | ------------------- |
| 360×800  | Dos cards, barra inferior, editor full-screen, hoja de orden | Pendiente navegador |
| 384×854  | Dos cards, título largo, context error y revisión            | Pendiente navegador |
| 412×915  | Dos cards, preview de impacto, temas y footer                | Pendiente navegador |
| 768×1024 | Rail tablet y grid adaptable; dialog centrado                | Pendiente navegador |
| 1280×900 | Sidebar con etiquetas, grid amplio y editor centrado         | Pendiente navegador |

B3.03 y B3.06 deben validar la nueva UI real en navegador; B6 registra aceptación
de Alberto en dispositivo físico. El propio usuario necesita main para probar la
PWA y no se migró el JSON. Esta fase cierra dirección, diseño y prototipo bajo
esa limitación; Q08 se decide a nivel de diseño, no se marca AC-20–22 aprobados.
Si se encuentra mejor diseño al verificar, ajustar tokens/UX y D25–D32.

## Alcance del prototipo

Es simulación efímera con datos simplificados, **no nuevo modelo persistente ni
código para reutilizar como runtime**. Demuestra decisiones, controles y
retroalimentación; no implementa almacenamiento v6, reglas completas, agenda,
búsqueda/filtros exhaustivos, ranking, validación de catálogo completa, recuperación
ante cuota ni todo el ciclo de vida real. El navegador Back/gesto del SO y
restauración completa de scroll se especifican para B3; el demo ofrece navegación
contextual, diálogos nativos y Escape. La compatibilidad, impacto y efectos
demostrados en los escenarios sintéticos no son prueba de COMMANDS de producción.
Las imágenes son placeholders, deliberadamente no portadas de juegos reales.
