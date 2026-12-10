# Registro de IA: autenticación, catálogo y productos

**Herramienta:** Claude (Anthropic).

## Qué se pidió

JWT con roles, endpoints de catálogo y CRUD de productos, con pruebas, siguiendo la
tabla de endpoints del PDF.

## Qué se aceptó

- JWT HS256 propio con `node:crypto`: valida el algoritmo del encabezado (rechaza `alg: none`),
  compara la firma en tiempo constante y se prueba contra manipulación del rol.
- Guards `AuthGuard` y `RolesGuard` con un decorador `@Auth('admin')`; el token se lee de
  `Authorization` o de `body.token` y se retira del body.
- Filtro global de errores con un único formato y el `detail` técnico controlado por
  `EXPOSE_ERROR_DETAILS`; `path` sin query string porque el login lleva la contraseña.
- Pruebas contra PostgreSQL real, con una base de datos nueva por archivo de pruebas.

## Qué se modificó

- **El login se corrigió tras releer el PDF.** La primera versión era `POST /auth/login`, devolvía
  `token`, expiraba y respondía un 401 genérico. Al construir los productos se releyó la tabla de
  endpoints y los criterios HU-03: debía ser `GET /auth/login`, devolver `{ accessToken }`, no
  expirar y distinguir usuario inexistente de contraseña incorrecta. Se corrigió en un commit
  aparte y se actualizaron las pruebas.
- La validación dejó de rechazar campos desconocidos (`forbidNonWhitelisted`): un cliente que
  reenvía el producto completo (con `id`) fallaba sin necesidad. Ahora se ignoran.
- El e2e de productos superaba las 300 líneas; se dividió en lectura y escritura con un
  ayudante común.

## Qué se descartó

- `@nestjs/jwt`: no se podía instalar en el entorno de trabajo; la implementación propia es
  corta y está cubierta por pruebas.
- Un login con mensajes genéricos: es mejor práctica, pero contradice el criterio HU-03.2. Queda
  documentado como riesgo aceptado en `docs/design.md`.
