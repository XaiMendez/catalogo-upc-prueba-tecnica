# Catálogo de productos UPC

Prueba técnica full-stack: API en NestJS, Front en Next.js y PostgreSQL.

> Estado: API completa (carga, autenticación, catálogo, productos y `/health`) y Front con login,
> listado, detalle, formulario y eliminación.

## Requisitos

Node 20 o 22 LTS, npm, Docker con Compose v2 y los puertos 5432, 3000 y 3001 libres.

## Cómo levantarlo

```bash
# 1. Base de datos (desde la raíz del repo; el .env ya está versionado)
docker compose up -d
docker compose ps          # el servicio db debe aparecer como (healthy)

# 2. API
cd api
npm install
npm run migration:run      # crea el esquema
npm run load               # carga inicial desde data/productos.csv
npm run start:dev          # API en http://localhost:3000

# 3. Front (en otra terminal)
cd web
npm install
npm run dev                # Front en http://localhost:3001
```

> **Orden importante:** `npm run migration:run` crea las tablas y debe ejecutarse **antes** de
> `npm run load`. Sin él, la carga falla con `relation "categories" does not exist`.

El Front lee `NEXT_PUBLIC_API_URL` y `NEXT_PUBLIC_JWT_SECRET` del `.env` de la raíz y envía el
secreto en el header `X-Jwt-Secret` en cada petición. Entra con `admin@prueba.local` o
`manager@prueba.local` (ver credenciales abajo).

### Problemas comunes

| Síntoma | Causa y solución |
|---|---|
| `relation "categories" does not exist` | Faltan las migraciones: ejecuta `npm run migration:run` en `api/` antes de la carga. |
| La API no arranca: puerto 3000 ocupado | Puede estar corriendo el contenedor `api`: `docker compose --profile app down`. |
| El Front dice «No se pudo conectar con la API» | La API no está levantada en `http://localhost:3000`: revisa `curl http://localhost:3000/health`. |
| `db` no aparece como `(healthy)` | Espera unos segundos y repite `docker compose ps`; si el puerto 5432 está ocupado, libéralo. |
| Quieres empezar de cero | `docker compose down -v` borra la base; vuelve a ejecutar migraciones y carga. |

## Front

- **Login y logout:** el token se guarda en `localStorage` y se descarta al cerrar sesión.
- **Listado:** tabla con descripción, UPC, categoría, subcategoría, fecha de alta y de modificación,
  con búsqueda. El detalle de cada producto está en `/products/:id`.
- **Admin:** crear, editar y eliminar (con confirmación). El UPC repetido se avisa antes de enviar,
  revisando el listado completo, y también si la API responde 409.
- **Formulario:** categoría y subcategoría se eligen de listas; al cambiar la categoría se recargan
  las subcategorías y se limpia la selección. Alta, modificación y usuarios se muestran y se envían.
- **Manager:** solo ve el listado y el detalle; no aparecen crear, editar ni eliminar, y la API
  responde 403 si lo intenta directamente.
- El token va en `Authorization` en las consultas y en el body (`token`) al crear, editar y eliminar.

## Carga inicial

Se puede ejecutar por comando o por endpoint (público, sin token):

```bash
cd api && npm run load
curl -X POST http://localhost:3000/load
```

Es idempotente: repetirla no duplica datos. Devuelve un resumen con los registros creados,
actualizados e iguales, las filas rechazadas con su motivo, los UPC repetidos resueltos y
los avisos. Con `data/productos.csv` da 112 productos, 5 categorías, 17 subcategorías y
5 filas rechazadas (ver «Supuestos y decisiones»).

## Salud y Docker

`GET /health` responde 200 con `{ status: "ok", database: { status: "up", latencyMs }, uptimeSeconds,
timestamp }` y 503 con `status: "error"` si la base de datos no responde en 2 segundos. Es público
porque lo usa el healthcheck de Docker.

La API también puede correr en un contenedor, con el healthcheck definido en `docker-compose.yml`
(perfil `app`, para que `docker compose up -d` siga levantando solo la base de datos):

```bash
docker compose --profile app up -d --build
docker compose ps                         # api y db deben aparecer como (healthy)
curl -X POST http://localhost:3000/load   # carga inicial; las migraciones corren al arrancar
```

No la levantes junto a `npm run start:dev`: ambas usan el puerto 3000.

## Credenciales y ejemplo de login

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin: consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager: solo consultar |

```bash
curl 'http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!' \
  -H 'X-Jwt-Secret: solo-para-pruebas-no-usar-en-produccion'
# {"accessToken":"eyJhbGciOiJIUzI1NiIs..."}
```

Usa comillas simples: en zsh el `!` entre comillas dobles se interpreta como historial.

## Endpoints

Todas las peticiones pueden llevar el header `X-Jwt-Secret`. En las consultas (GET) el token va
en `Authorization: Bearer <token>`; al crear, editar y eliminar va en el body (campo `token`),
aunque también se acepta `Authorization`.

| Método | Ruta | Descripción | Token | Rol |
|---|---|---|---|---|
| GET | `/auth/login?username=&password=` | Devuelve `{ accessToken }` | No | — |
| GET | `/products` | Lista todos los productos | Sí | admin, manager |
| GET | `/products/:id` | Detalle de un producto | Sí | admin, manager |
| POST | `/products` | Crea un producto | Sí | admin |
| PUT / PATCH | `/products/:id` | Actualiza un producto | Sí | admin |
| GET | `/products/:id/delete` | Elimina (enlace de la tabla) | Sí | admin |
| DELETE | `/products/:id` | Elimina | Sí | admin |
| GET | `/categories` | Lista las categorías | Sí | admin, manager |
| GET | `/categories/:code/subcategories` | Subcategorías de una categoría | Sí | admin, manager |
| POST | `/load` | Carga inicial | No | — |
| GET | `/health` | Estado de la API y de la base de datos (200 o 503) | No | — |

**Colección de Postman:** importa `docs/postman/catalogo-upc.postman_collection.json` (también sirve en
Insomnia). Ejecuta primero *Auth > Login admin*, que guarda el token; todas las peticiones envían
`X-Jwt-Secret` y, en crear, editar y eliminar, el token va en el body. Las variables `baseUrl` y
`jwtSecret` se cambian en la propia colección.

Cuerpo de `POST` y `PUT`/`PATCH` (obligatorios: `upcCode`, `categoryCode`, `subCategoryCode`):

```json
{
  "upcCode": "012345678905",
  "upcDescription": "Jugo de naranja 1L",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-JUG",
  "dateAdded": "2026-01-15T14:30:00Z",
  "addedBy": "admin@prueba.local",
  "updatedDate": "2026-01-15T14:30:00Z",
  "modifiedBy": "admin@prueba.local",
  "token": "<accessToken>"
}
```

Errores: 400 (validación), 401 (sin token o inválido), 403 (rol insuficiente), 404 (no existe)
y 409 (UPC repetido), con el formato `statusCode`, `message`, `error`, `path`, `timestamp` y,
si `EXPOSE_ERROR_DETAILS=true`, `detail` en errores inesperados.

## Pruebas

Con la base de datos arriba:

```bash
cd api
npm test            # unitarias: carga, autenticación, guards, reglas de productos, filtro de errores
npm run test:e2e    # contra PostgreSQL real: esquema, carga, login, guards, catálogo y productos
npm run lint && npm run format:check && npm run build
```

Las pruebas e2e crean y eliminan sus propias bases de datos; no tocan `productos_upc`.

## Migraciones

```bash
cd api
npm run migration:run      # crea el esquema
npm run migration:revert   # revierte la última migración
```

## Variables de entorno

`.env` está versionado a propósito, porque la prueba lo exige, y solo contiene valores de
prueba. Las variables que usa la API: `DATABASE_URL`, `API_PORT`, `JWT_SECRET`,
`EXPOSE_ERROR_DETAILS` y, opcionales, `CSV_PATH`, `RUN_MIGRATIONS` (aplica las migraciones al
arrancar, lo usa el contenedor) y `JWT_EXPIRES_IN_SECONDS` (sin ella el token no expira, como pide
la prueba).

## Supuestos y decisiones

Detalle y motivos en `docs/design.md`. Lo principal:

- **UPC** como `bigint` único, expuesto siempre con 12 dígitos; la clave natural es el UPC
  (`Id` del CSV no es único: el 50 aparece dos veces).
- **Carga:** carga las filas válidas y rechaza, con motivo, las que romperían las reglas del
  negocio (UPC inválido, categoría o subcategoría vacías, subcategoría de otra categoría).
  Los UPC repetidos se resuelven quedándose con el registro más reciente.
- **Contraseñas** guardadas con hash scrypt, no legibles (el PDF las pide legibles).
- **`X-Jwt-Secret`:** si llega, debe coincidir con el secreto del servidor; el token siempre
  se firma con el del servidor.
- **Riesgos aceptados por el enunciado:** token sin expiración, credenciales en la URL del
  login, borrado por GET, CORS abierto y `.env` versionado.

## Uso de IA

Ver `ia/README.md`.
