# Registro de IA: arranque del proyecto

**Herramienta:** Claude (Anthropic).

## Qué se pidió

Revisar el enunciado de la prueba (PDF, CSV, `docker-compose.yml` y `.env.example`), proponer un plan
por fases que deje los extras para el final y escribir la estructura inicial: raíz del repositorio,
CI, documentación, un script que calcula los conteos esperados del CSV y el esqueleto de la API.

## Qué se aceptó

- El plan por fases y el flujo de trabajo: una rama por tarea, integrada con un PR (merge commit,
  sin squash) en `develop` y de ahí a `main`, con commits en inglés en formato Conventional Commits.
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

- Firmar commits con una identidad distinta a la del autor.
