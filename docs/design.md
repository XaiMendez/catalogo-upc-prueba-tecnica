# Nota de diseño

## Arquitectura

Web (Next.js, puerto 3001) → API (NestJS, puerto 3000) → PostgreSQL (5432).
El cargador del CSV vive dentro del API y reutiliza sus validaciones.
Capas del API: controller → service → repositorio, con DTOs de entrada y salida.

## Modelo de datos

- `category(code PK)`
- `subcategory(code PK, category_code FK)`
- `product(id, source_id, upc_code bigint UNIQUE, upc_description, category_code,
  subcategory_code, date_added, updated_date, added_by, modified_by)`
- `user(username único, password_hash, role)`

`source_id` no es único: el Id 50 del CSV aparece dos veces con productos distintos.
La clave natural es el UPC.

## Decisiones que se apartan del PDF

| Tema | PDF | Decisión | Motivo |
|---|---|---|---|
| Contraseñas | Legibles desde la BD | scrypt (`node:crypto`) con sal aleatoria | No se guardan secretos reversibles y no añade dependencias |
| `X-Jwt-Secret` | La API usa el que llega | Se valida contra el del servidor | Evita que cualquiera firme un token admin |
| Carga | "Todas las filas tal como vienen" | Solo las válidas, con reporte de rechazos | Las filas inválidas violan el UPC único y los campos obligatorios |
| Errores | Detalle técnico completo | Activado por `EXPOSE_ERROR_DETAILS`, sin secretos | Cumple la prueba sin filtrar credenciales |

## Riesgos aceptados (impuestos por el PDF)

Token sin expiración, login por `GET` con credenciales en la URL, eliminar por `GET`,
CORS abierto, token en `localStorage` y `.env` versionado (con valores de prueba).

## Fuera de alcance

CRUD de categorías y subcategorías, administración de usuarios.

## Con más tiempo

Expiración y revocación de tokens, `POST /auth/login`, `DELETE` como única vía de
borrado, rate limiting y despliegue.
