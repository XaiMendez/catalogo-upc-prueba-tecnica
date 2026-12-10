# Nota de diseño

## Arquitectura

Web (Next.js, puerto 3001) → API (NestJS, puerto 3000) → PostgreSQL (5432).
El cargador del CSV vive dentro de la API y reutiliza sus validaciones.
La API se organiza por dominio, cada uno con su módulo: `auth`, `catalog`, `products`,
`users`, `loader`, `database`, `config` y `common` (filtro de errores). Capas: controller →
service → repositorio TypeORM, con DTOs validados en el borde. Las reglas de integridad
(UPC único, subcategoría de su categoría) viven también en la base de datos.

## Salud y despliegue

`GET /health` es público y comprueba la base de datos con un `SELECT 1` y un tope de 2 segundos;
responde 503 si falla y no expone el motivo. La API tiene `Dockerfile` (compilación y ejecución en
etapas, usuario sin privilegios) y un servicio `api` en `docker-compose.yml` bajo el perfil `app`,
con healthcheck sobre `/health`. El contenedor no trae `ts-node`, por eso `RUN_MIGRATIONS=true`
aplica las migraciones al arrancar con las clases ya compiladas.

## Modelo de datos

- `categories(code PK, name)`
- `subcategories(code PK, category_code FK)`; clave única `(code, category_code)`
- `products(id, source_id, upc_code bigint UNIQUE, upc_description, category_code,
  subcategory_code, date_added, updated_date, added_by, modified_by)` con clave foránea
  compuesta `(subcategory_code, category_code)` → `subcategories(code, category_code)`
- `users(id, username único, password_hash, role)`

`source_id` no es único: el Id 50 del CSV aparece dos veces con productos distintos.
La clave natural es el UPC. Las fechas son `timestamptz`.

## Autenticación

- JWT HS256 firmado con `node:crypto` (sin dependencias nuevas), con el rol dentro del token.
- `GET /auth/login` devuelve `{ accessToken }`; el token no expira salvo que se defina
  `JWT_EXPIRES_IN_SECONDS`.
- El token se acepta en `Authorization: Bearer` o en `body.token`; el guard lo retira del body.
- Los guards (`AuthGuard`, `RolesGuard`) y el decorador `@Auth('admin')` protegen cada ruta;
  el manager recibe 403 en cualquier ruta de escritura.

## Decisiones que se apartan del PDF

| Tema | PDF | Decisión | Motivo |
|---|---|---|---|
| Contraseñas | Legibles desde la BD | scrypt (`node:crypto`) con sal aleatoria | No se guardan secretos reversibles y no añade dependencias |
| `X-Jwt-Secret` | La API usa el que llega | Si llega, debe ser igual al del servidor; el token se firma siempre con el del servidor | Evita que cualquiera firme un token admin eligiendo el secreto |
| Carga | «Todas las filas tal como vienen» | Solo las válidas, con reporte de rechazos | Las filas inválidas violan UPC de 12 dígitos, campos obligatorios o la regla subcategoría-categoría |
| Errores | Detalle técnico completo | Activado por `EXPOSE_ERROR_DETAILS`, sin secretos ni query string | Cumple la prueba sin filtrar credenciales |
| Campos desconocidos | No indica | Se ignoran (`whitelist`) en vez de rechazarse | Un cliente que reenvía el objeto completo (`id`, `sourceId`) no falla |

Sin desviación: el login es `GET` con credenciales en la URL, el token no expira y los 401
distinguen «usuario inexistente» de «contraseña incorrecta», tal como lo piden los criterios.

## Riesgos aceptados (impuestos por el PDF)

Token sin expiración, login por `GET` con credenciales en la URL, eliminar por `GET`,
CORS abierto, token en `localStorage` y `.env` versionado (con valores de prueba).
Los mensajes de login revelan si el usuario existe (criterio HU-03.2).

## Fuera de alcance

CRUD de categorías y subcategorías, administración de usuarios.

## Con más tiempo

Expiración y revocación de tokens, `POST /auth/login`, `DELETE` como única vía de
borrado, rate limiting, paginación del listado, documentación OpenAPI (Swagger) y despliegue.
