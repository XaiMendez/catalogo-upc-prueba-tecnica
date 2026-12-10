# Convenciones y estándares

Cada regla indica cómo se hace cumplir. Lo que no tiene herramienta se revisa en el PR.

## TypeScript (API y Front)

- Modo `strict`; sin `any` (ESLint). Un `@ts-ignore` exige descripción en la misma línea.
- Tipos de retorno explícitos en funciones exportadas; `readonly` donde aplique.
- Nombres: `camelCase` para variables y funciones, `PascalCase` para clases y tipos,
  `UPPER_SNAKE_CASE` para constantes, `kebab-case` para archivos.
- Máximo 300 líneas por archivo (ESLint). Formato con Prettier (`format:check` en el CI).

## NestJS (API)

- Un módulo por dominio. Controllers delgados (HTTP y DTOs); la lógica vive en services.
- Entradas validadas con DTOs y `class-validator`; `ValidationPipe` global con `whitelist` y `transform`.
- Autenticación y roles con guards y decoradores; errores con un filtro global.
- Configuración solo vía `ConfigService` y validada al arrancar; nunca `process.env` directo.
- Sufijos: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.dto.ts`, `*.entity.ts`,
  `*.spec.ts` junto al código y e2e en `test/`.
- Pruebas contra PostgreSQL real, no SQLite.

## PostgreSQL y TypeORM

- Esquema solo por migraciones; `synchronize` desactivado.
- Tablas en plural y columnas en `snake_case`; claves foráneas e índices explícitos.
- Las reglas de integridad (UPC único, subcategoría de su categoría) viven en la BD.
- Fechas en `timestamptz` (UTC); consultas siempre parametrizadas.

## Next.js y React (Front)

- App Router. Componentes de servidor por defecto; `'use client'` solo donde haga falta.
- Componentes funcionales con hooks y props tipadas; archivos de componentes en `PascalCase`.
- Un único cliente HTTP en `lib/`; ningún `fetch` suelto en los componentes.
- Formularios accesibles (etiquetas asociadas, mensajes de error visibles).
- Solo variables `NEXT_PUBLIC_*` llegan al navegador.

## API REST

- Recursos en plural, códigos HTTP correctos (400, 401, 403, 404, 409) y un solo formato de error:
  `statusCode`, `message`, `error`, `path`, `timestamp` y `detail` (solo con `EXPOSE_ERROR_DETAILS`).
- UPC como texto de 12 dígitos; fechas ISO 8601 UTC sin milisegundos.

## Python (scripts)

- PEP 8, nombres descriptivos, funciones pequeñas y docstring de módulo.

## Git

- Conventional Commits en inglés: `tipo(alcance): mensaje en imperativo`, máximo 72 caracteres.
- Ramas de tarea desde `develop`, PR a `develop` sin squash; `develop` a `main` al cerrar cada fase.
- Cada PR indica qué hace, qué se verificó y cómo, y qué no se verificó.

## Seguridad y datos

- Ningún secreto real en el repo, logs ni errores (el `.env` versionado solo trae valores de prueba).
- Sin datos personales en logs ni fixtures de prueba.
- Toda entrada se valida en el borde; toda llamada externa lleva timeout.
