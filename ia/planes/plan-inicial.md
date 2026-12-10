# Plan inicial

Plan acordado antes de escribir código. Las decisiones que se apartan del PDF están
justificadas en `docs/design.md`.

## Alcance

HU-01 a HU-04 (obligatorias) y extras HU-E1 (pruebas), HU-E2 (`/health`) y HU-E3
(selects dependientes).

## Decisiones

| Tema | Decisión |
|---|---|
| Contraseñas | scrypt de `node:crypto` (sustituye a bcrypt: sin dependencias nuevas); el PDF las pide legibles y se documenta como desviación |
| `X-Jwt-Secret` | Si llega, debe coincidir con el secreto del servidor; el token siempre se firma con el del servidor |
| Token | `Authorization` o `body.token`; sin expiración; `GET /auth/login` como pide el PDF; además `DELETE /products/:id` |
| UPC | `bigint` con `UNIQUE`; se muestra con 12 dígitos |
| Fechas | `timestamptz`; ISO UTC sin milisegundos en la API |
| Carga del CSV | Rechaza filas inválidas y reporta; upsert por UPC |
| `.env` | Versionado, solo con valores de prueba |

## Resultado esperado de la carga (120 filas)

112 productos, 5 categorías, 17 subcategorías, 5 rechazadas (Ids 104, 105, 112, 113,
114) y 3 duplicados absorbidos (Ids 2, 101 y 103). Se calcula de forma independiente
con `scripts/expected-counts.py`.

## Fases

| Fase | Contenido | Hecha cuando |
|---|---|---|
| 1 | Andamiaje, BD, modelo y migraciones | El compose queda healthy y la migración corre en limpio |
| 2 | Cargador con pruebas | Da 112 y 5; la segunda corrida es idéntica |
| 3 | Auth, roles y catálogo | 401 y 403 comprobados con e2e |
| 4 | CRUD de productos | 400, 404 y 409; fechas sin ms; UPC de 12 dígitos |
| 5 | Front | Login, tabla, formulario, eliminar y manager sin acciones |
| 6 | Cierre | `/health`, README, design.md, ia/, criterios de aceptación |

## Estándares

TypeScript `strict`; máximo 300 líneas por archivo; DTOs validados en el borde; pruebas
contra PostgreSQL real; un PR por fase con "qué se verificó y qué no".

## Flujo de trabajo

- Ramas de tarea (`feat/...`, `chore/...`, `docs/...`) salen de `develop` y vuelven a
  `develop` con un PR, fusionado sin squash.
- `develop` se integra a `main` al cerrar cada fase, con el CI en verde.
- Commits en inglés con Conventional Commits (`tipo(alcance): mensaje en imperativo`,
  máximo 72 caracteres).
