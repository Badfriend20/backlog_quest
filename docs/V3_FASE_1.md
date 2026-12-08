# Fase 1: integridad y recuperación

- Compatibilidad entre canales y recursos por identificadores, sin restricciones implícitas para respaldos antiguos.
- Centro de recuperación: diagnóstico descargable, errores y advertencias, vista previa del respaldo anterior y restauración explícita.
- Importación bloqueada si se detectan IDs duplicados o relaciones estructurales inválidas; referencias históricas se conservan como advertencias.
- Fusión por campo y adición de contenidos, modalidades y recorridos cerrados. Los IDs existentes se conservan; no se reasignan misiones, recorridos ni posiciones. No se importan recorridos activos.
- Escritura protegida contra pestañas obsoletas, respaldo anterior, deshacer y recuperación de demostración.
- Pruebas automatizadas de integridad, relaciones y migración.

## Respaldo privado

El respaldo no se sube al repositorio. Ejecutar localmente con Node y dependencias instaladas:

```sh
BQ_PRIVATE_BACKUP=/ruta/respaldo.json npm test -- src/features/backlog/infrastructure/privateMigration.test.ts
```

Verifica conservación de identificadores, orden, relaciones y estabilidad de ida y vuelta. El test se omite en CI si no se proporciona la variable. No registrar el contenido del respaldo en servicios externos. La comprobación estructural local no equivale a ejecutar este test.
