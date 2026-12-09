# Registro de IA: arranque del proyecto

**Herramienta:** Claude (Anthropic).

## Qué se pidió

Revisar la prueba técnica, proponer un plan por fases y escribir la estructura inicial
(raíz del repo, CI, documentación, script de conteos y esqueleto de la API).

## Qué se aceptó

- El plan por fases y el flujo `tareas → develop → main` con commits en inglés.
- El análisis del CSV (112 productos, 5 filas rechazadas) y su script independiente.
- El esqueleto de la API con TypeScript estricto y ESLint.

## Qué se modificó

- El esqueleto del Front se había escrito antes de tiempo; se dejó fuera hasta la fase 5
  para respetar el orden del plan.
- El CI se ajustó para saltarse los jobs hasta que exista cada proyecto, y así no queda rojo.
- Se añadió un aviso de "valores solo de prueba" al `.env` versionado.
- Al ejecutar las pruebas apareció `Reflect.getMetadata is not a function`; se corrigió
  cargando `reflect-metadata` en la configuración de Jest.

## Qué se descartó

- Línea de co-autoría de la IA en los commits (decisión del autor).
- Firmar commits con una identidad distinta a la del autor.
