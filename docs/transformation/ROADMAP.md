# Hoja de ruta y criterios de salida

El bloque 0 establece el producto; 1 define el dominio, 2 la UX, 3 fundación, 4
funciones esenciales, 5 planificación, 6 corte. Cada uno se ejecuta cuando Alberto
solicita continuar, con la tarea siguiente que conste en PROGRESS. La lista de tareas se marca al verificar cada resultado y se mantiene sincronizada con PROGRESS.
No iniciar código
de aplicación antes de cerrar dominio y diseño (1/2). No sustituir main hasta 6.
Los intervalos son bloques de trabajo verificables, no estimaciones de calendario.

## B0 · Producto e inventario (cerrado)

- [x] B0.01 Confirmar baseline de producción, versión/rama, alcance y política sin
      retrocompatibilidad; revisar documentos, tipos, pantallas, comandos y pruebas existentes.
- [x] B0.02 Inventariar capacidades por vistas, catálogos, planificación, preferencias,
      portabilidad, PWA y extensiones. Marcar conservar, rediseñar, fusionar o retirar,
      corte/extensión/fuera y bloque correspondiente; no confundir característica con pantalla.
- [x] B0.03 Identificar causas y regresiones reportadas (no solo síntomas), contrastar con
      una muestra privada del respaldo mediante auditoría local exacta y sin registrar datos.
- [x] B0.04 Definir propósito, perfil genérico, organización de navegación y principios,
      decisiones aceptadas y cuestiones abiertas (los detalles pertenecen a los siguientes bloques).
- [x] B0.05 Matriz de criterios de aceptación y plan; registrar extensiones candidatas,
      riesgos y mecanismo de continuidad; router para retomar.
- [x] B0.06 Revisar consistencia documental, enlaces e IDs, formato; comprobar baseline,
      persistir docs y rama remota sin alterar runtime.

Salida: PRODUCT, CAPABILITY_INVENTORY, FINDINGS, DECISIONS, ACCEPTANCE, ROADMAP, PROGRESS
y README de transformación, router raíz. Baseline verificable, lista de capacidades con
disposición, criterios claros y siguiente tarea. Esta salida no implica que las pruebas
de 5.0 estén ejecutadas.

## B1 · Dominio y JSON (cerrado)

**Entrada:** B0 cerrado; resolver Q01–Q06.

- [x] B1.01 Lenguaje canónico y matriz de entidades/relaciones para gaming, lectura,
      aprendizaje, proyectos y genérico. Identidad de actividad, partes, accesos, plataforma,
      recurso, entorno y ejecución; qué es opcional, qué significa ausencia/no aplica.
- [x] B1.02 Diseñar compatibilidad: reglas generales por plataforma/recurso/entorno,
      excepciones y desconocido; elegir estrategia sin multiplicar vínculos y sin afirmar
      que toda combinación es ejecutable. Casos Steam en varios equipos, misma máquina
      con varios entornos, Nintendo, libro físico y curso sin plataforma. Definir alias,
      fusión, reasignación futura, retiro y eliminación con snapshots y resolución de conflictos.
- [x] B1.03 Separar estados y transiciones de actividad/intención/disponibilidad/ejecución:
      crear, programar, comenzar, pausar, aplazar, continuar, abandonar, terminar parte
      o actividad, volver a jugar, corregir vs realizar cambio real. Progreso, agregados
      históricos y sesión real; no inventar hechos ni continuidad de progreso.
- [x] B1.04 Definir política de planificación: entradas opcionales, orden/pins, prioridad
      general vs de recurso, asignación fija/automática, elegibilidad y agenda; no elegir
      aún fórmula/pesos (B5). Catálogos y metas/sesiones/privacidad como capacidades opcionales.
- [x] B1.05 Definir contrato canónico JSON nuevo: raíz/espacio/versión, identidad, cardinalidad,
      referencias, snapshots, opcionalidad, tipos, estados, validaciones y mensajes; distinguir
      persistent/config portable vs UI efímera. Ejemplos sintéticos completos y mínimos
      (incl. espacio vacío, multi-entorno, fusiones, cambios de contexto, agenda opcional,
      distintos perfiles), contraejemplos y reglas de integridad.
- [x] B1.06 Matriz de correspondencia del documento actual v5 -> modelo nuevo **conceptual**:
      hechos, referencias, campos agregados/custom, preferencias e historial, cómo resolver
      ambigüedades y qué no migrar automáticamente. No convertir todavía el respaldo de producción.
- [x] B1.07 Documentar contratos de comandos clave y casos/invariantes, comprobar contra AC
      e inventario. Revisar extensiones Q07 y registrar decisiones que afectan el modelo;
      consultar a Alberto si falta una decisión de producto. Cerrar DOMAIN_MODEL.md,
      DATA_SCHEMA.md, DECISIONS y PROGRESS con ejemplos y lista de pruebas a construir.

Salida: un único modelo de trabajo/persistencia sin espejo ni backward compatibility;
contrato de datos y reglas comprensibles, ejemplos sintéticos para todos los espacios;
todas las ambigüedades de B1 decididas o bloqueadas explícitamente y próximas tareas. El
resultado del bloque es especificación y verificación de ejemplos (no declararlo app
implementada ni UI lista). AC-01–19, 23–27 y 29 a nivel de contrato. Documentos: [modelo](DOMAIN_MODEL.md),
[contrato](DATA_SCHEMA.md), [comandos e invariantes](COMMANDS.md),
[mapa de conversión](CONVERSION_MAP.md) y
[verificador](contract/verify_contract.py). Q01–Q06 cerradas en diseño; Q07 parcial,
UI/extensiones pendientes. No hay aceptación de runtime ni conversión real.

## B2 · Experiencia de usuario y sistema de diseño (cerrado en diseño)

**Entrada:** B1 cerrado y datos/relaciones acordados; resolver Q07–Q08.

- [x] B2.01 Inventario visual de 4.0.6: primitives, tokens/temas, cards, selectores, acciones,
      toolbar, modales, navegación y estados. Clasificar reutilizar/adaptar/reemplazar; usar
      solo UI desacoplada, no controladores legacy. Capturas/prototipos propios, sin datos reales.
- [x] B2.02 Arquitectura de información y navegación por intención; definir qué resuelve cada
      vista, buscador, ubicación catálogos y cuándo se muestran capacidades; probar varios perfiles.
- [x] B2.03 Prototipar flujos completos desde espacio vacío: alta mínima, detalle/alta contextual,
      cambio de entorno, multi-acceso y partes, iniciar/continuar/registrar, finalizar y editar
      futuro. Asegurar que el botón de guardar siempre explica lo que falta.
- [x] B2.04 Prototipar organización general de Lista y recurso: revisión, prioridad, movimiento
      exacto, pin, asignación fija/automática, selección por filtros, preview de fusionar/
      reasignar/retirar/eliminar y confirmación; no agregar controles redundantes a las cards.
- [x] B2.05 Especificar tokens, paleta y contraste, tipografía, escala adaptable, espaciado,
      iconografía, estados, componentes semánticos (Button/IconButton, chip vs select,
      card/toolbar, layout/editor/drawer/selector, confirmación/feedback, empty/error/loading).
      Definir target ≥44 px, teclado/foco, navegación Back, responsive, largo de cadenas.
- [x] B2.06 Prototipos móvil 360/384/412, tablet/desktop y temas; casos de contenido largo,
      interacción, accesibilidad y cancelación. Mostrar alternativas solo si resuelven algo;
      cerrar USER_FLOWS.md/DESIGN_SYSTEM.md y decisiones. Dirección de diseño entregada;
      por falta de binario de navegador, gate geométrico y revisión de capturas se trasladan
      explícitamente a B3.03/B3.06; aceptación física y feedback de Alberto pendientes B6.

Salida: flujos con prototipo verificable, componentes/variantes/estados y criterios de
aceptación visual especificados (AC-20–22 y flujos de uso), sin recrear pantallas por
costumbre. Evidencia: [auditoría visual](VISUAL_AUDIT.md), [flujos](USER_FLOWS.md),
[sistema visual](DESIGN_SYSTEM.md), [prototipo](prototype/index.html) y
[verificación](prototype/VERIFICATION.md). 13 pruebas DOM/contraste, sin navegador real.
D32 registra traslado a B3; CI final 52345233192 aprobó el gate real de ambos. Aceptación física pendiente B6.

## B3 · Fundación desde cero (cerrado técnico)

**Entrada:** B1 y B2 cerrados. Q09. No copiar la app anterior.

- [x] B3.01 Elegir stack/estructura con justificación y pruebas arquitectónicas que eviten
      dependencias circulares, store de dominio espejo, capas inútiles y UI con I/O directa.
      Mantener stack actual si es la opción más simple; no asumir frameworks innecesarios.
      Documentar ARCHITECTURE.md, actualizar router.
- [x] B3.02 Inicializar nuevo runtime en rama de transformación con modelo canónico, validador,
      repositorio de datos, comando transaccional, estrategia de deshacer/recuperación y
      persistencia por espacio; separar claves/formatos anteriores (no leer ni pisar legacy).
      Confirmar ergonomía, cuotas y errores simulados, concurrencia de pestañas.
- [x] B3.03 Sistema visual reutilizable según B2, temas y accesibilidad, navegación y shell
      responsive, formularios/gestión de estado/feedback comunes; probar con muestra sintética.
      Ejecutar gate visual pendiente de B2 (layout real, contraste, focus/Back, capturas y
      revisión) y verificar primitives/runtime a 360/384/412/768/1280; no aprobar AC por DOM.
- [x] B3.04 Crear/cambiar/archivar/restaurar espacios, alta limpia de diferentes perfiles,
      reutilización/copia explícita, demo como espacio aislado, configuración portable.
- [x] B3.05 Exportar/importar restringido al contrato nuevo, revisión de impacto, respaldo
      y recuperación; PWA/offline, buscar actualizaciones, versión y despliegue preview
      aislado si viable. No publicar 5.0 a main.
- [x] B3.06 Primera sección vertical (espacio vacío, alta mínima, persistir/recargar, buscar,
      exportar/importar) con pruebas de dominio, integración y browser; presupuesto de
      rendimiento sintético. CI específica nueva rama y evidencias. Documentar discrepancias.

Salida: base nueva ejecutable, aislada, transaccional, visualmente coherente, round-trip
con ejemplos nuevos y fallos comprobados. AC-01–03,16,20–26 parciales o aprobados
según alcance. Runtime y CI existentes de 4.0.6 no son evidencia de la nueva app.

## B4 · Núcleo funcional y relaciones (cerrado técnico)

Checkpoint y límites: [B4_CORE.md](B4_CORE.md). B4.01–06 cerrados a su alcance técnico, CI final 52390078186 aprobado y evidencia revisada. AC transversales y UX física conservan sus pendientes en B5/B6.

- [x] B4.01 Biblioteca y detalle único: alta/edición, portadas, metadatos, filtros,
      grid/lista, prioridad, privacidad, archivo, dependencias, selección/duplicación.
- [x] B4.02 Catálogos contextuales, reglas compatibles por recurso/entorno/plataforma/acceso,
      opciones y excepciones, altas transaccionales, conteos de impacto, fusión/reasignación/
      retiro/eliminación en lote y recuperación. Incluye el problema de las 85 referencias
      como escenario sintético sin copiar datos privados.
- [x] B4.03 Contenidos opcionales, accesos/ediciones y contexto/preferencia. Crear actividad
      completa sin hijos, o partes cuando sean reales; corrección y mantenimiento de relaciones.
- [x] B4.04 Ejecuciones canónicas: iniciar, continuar, planificar, registrar pasado, cambios
      de contexto, transiciones, resultado/scope, deshacer y feedback. Vistas de en curso,
      historial y métricas derivadas, medidas y sesiones según alcance decidido.
- [x] B4.05 Funciones de extensión acordadas en D15/Q07 y datos existentes. Pruebas
      desde espacios vacíos de perfiles, fixture grande; validar copia/portabilidad,
      privacidad y coherencia visual sin repetir pantallas/acciones.
- [x] B4.06 Criterios AC-01–16, AC-20–26 y AC-30 pertinente; no pasar B5 con un vínculo o
      ejecución canónica defectuosos. Registrar límites/criterios pendientes.

## B5 · Planificación, prioridades y rotación (cerrado técnico)

[B5_PLANNING.md](B5_PLANNING.md): fórmula, implementación y gate [52405938333](https://github.com/Badfriend20/backlog_quest/actions/runs/52405938333) aprobado. B5.01–06 cerrados a su alcance técnico; B6 confirma aceptación física y alcance final.

- [x] B5.01 Lista opcional, intención, manual y sugerida; prioridad inline compartida,
      posición exacta, teclado/táctil, pin liberable, revisión/selección de todos los filtros.
- [x] B5.02 Asignación futura automática/fija, por actividad y grupo; prioridad física
      por recurso, compatibilidad heredada, explicación de bloqueos y preview de cambios.
- [x] B5.03 Recomendar contextos elegibles, prioridad/orden/deuda de uso/diversidad; preferir
      variedad entre equipos físicos sin ignorar intención/fecha/dependencia. Definir fórmula,
      pesos y tests comparables, mostrar razones y último uso; ranking puro y simulación si
      acordada, no mutar manual. Resolver Q10.
- [x] B5.04 Plan opcional, franjas y perfiles, calendario derivado, conflictos y excepciones,
      duración estimada vs sesiones reales; gestionar actividad aunque no tenga horario.
- [x] B5.05 Inicio con continuar/próximos, sugerencias explicables y mecanismos de repriorizar,
      postergar o iniciar sin ruido; métricas y módulos según capacidades.
- [x] B5.06 AC-17–19, AC-29, AC-30 pertinente y regresión completa de B3/B4. Revisar
      extensiones pendientes y cerrar UX/rendimiento/privacidad con evidencia.

## B6 · Conversión, verificación integral, corte

Checkpoint en [B6_CONVERSION.md](B6_CONVERSION.md) y PROGRESS: B6.02–03
cerradas técnicamente para la copia privada vigente; B6.01 y B6.04 cerradas técnicamente, B6.05–06 pendientes. No se afirma aceptación integral ni se promociona main.

- [x] B6.01 Revisar inventario, cerrar todas las C de corte y documentar resolución de
      Ext./Fuera (equivalencia, preservación y fecha/criterio de diferimiento). Revisar diferencias
      visibles con Alberto; no trasladar accesorios por nostalgia ni perder datos sin autorización.
      Cierre técnico: [B6_RECONCILIATION.md](B6_RECONCILIATION.md) documenta F01–F68,
      evidencia local y los seis diferimientos avanzados Q07. B6.04 valida integralmente;
      no es aceptación física ni aprobación de publicación.
- [x] B6.02 Pedir último respaldo o paquete de espacios; mantener original íntegro fuera de
      repo. Confirmar decisiones Q11 (equipos equivalentes vs vendidos/reemplazados,
      contextos ambiguos, accesos/compatibilidad) sin suponer. Script puntual fuera del
      nuevo runtime; mapa de campos y de identidades, reporte agregado y excepciones.
- [x] B6.03 Validar la conversión con lector nuevo, integridad, importación/exportación/
      recarga, hechos y relaciones conciliados; confrontar resultados con original y
      revisar excepciones con Alberto. No falsificar progresos/fechas/sesiones, no incluir
      respaldo privado en código, fixtures, CI ni Pages.
- [x] B6.04 Validación de todo AC de corte, tests/format/lint/arquitectura/build/PWA,
      navegador móvil/escritorio y accesibilidad/rendimiento; evidencia de comparación de
      flujos, prueba de aceptación física cuando disponible. Resolver Q12 (preview/corte).
- [x] B6.05 Preparar backup, release y rollback (conservar código/almacenamiento v4 hasta
      aceptación), claves nuevas, corte explícito. Confirmar estrategia de prueba del
      usuario (si solo puede probar Pages/main, acordar cómo controlar corte y recuperación).
- [x] B6.06 Integrar main cuando aprobado el corte; verificar JSON de versión, assets y
      PWA servidos; entregar respaldo convertido por vía autorizada. Registrar despliegue,
      evidencia y aceptación física/pendiente; actualizar docs, changelog, README y router.
      Consolidar seguimiento y definir mantenimiento después de 5.0.

## Cómo se cierra o se interrumpe una fase

Actualizar PROGRESS con fecha local, rama y base, tareas hechas y faltantes,
decisiones, evidencia exacta y limitaciones, próxima tarea enlazada (no «seguir
trabajando»). Mantener ROADMAP, ACCEPTANCE e inventario coherentes con los cambios;
guardar checkpoint en remoto y verificar ref (sin forzar una rama ajena). En caso de
interrupción persiste también el estado parcial sin declarar éxito. No avanzar Bn+1 si
no terminó Bn ni se autorizó una replanificación. Si en un bloque se descubre un mejor
enfoque, actualizar primero los contratos/decisiones afectados sin perpetuar compatibilidad.

B6.04: [B6_GATE.md](B6_GATE.md), gate local integral y conversión repetida, CI [52560556272](https://github.com/Badfriend20/backlog_quest/actions/runs/52560556272) aprobada. Q12 y aceptación física pendientes. No publicar. B6.05 puede
preparar el procedimiento sin efectuar el corte solo con el alcance acordado.

29-12-2026: Q12 resuelta por Alberto: corte directo cuando completado el gate técnico; no dispone de prueba previa física. B6.05 cerrada en alcance de preparación, rama rollback/4.0.6-pre-v5. B6.06 candidato en validación, antes de publicar main. La aceptación física queda registrada como no disponible, no aprobada.

**Cierre B6.06:** 43/43 tareas en su alcance técnico acordado. CI [52566021776](https://github.com/Badfriend20/backlog_quest/actions/runs/52566021776) y Pages [52566752957](https://github.com/Badfriend20/backlog_quest/actions/runs/52566752957) verdes; main 5.0.0 y sitio verificado por HTTP/Chromium. Aceptación física/actualización desde instalación legacy real no disponibles por Q12, se registran como no comprobadas. No quedan fases de reconstrucción bloqueantes. Mantenimiento en main; futuras extensiones Q07 por solicitud expresa.
