# Catálogo de productos UPC

Prueba técnica full-stack: API en NestJS, Front en Next.js y PostgreSQL.

> Estado: en construcción. Cada sección se completa a medida que avanzan las fases
> descritas en `ia/planes/plan-inicial.md`.

## Requisitos

Node 20 o 22 LTS, npm, Docker con Compose v2 y los puertos 5432, 3000 y 3001 libres.

## Base de datos

```bash
docker compose up -d
docker compose ps   # el servicio db debe aparecer como (healthy)
```

## Migraciones

Con la base de datos arriba:

```bash
cd api
npm install
npm run migration:run      # crea el esquema
npm run migration:revert   # revierte la última migración
npm run test:e2e           # prueba el esquema contra PostgreSQL real
```

## Carga inicial

Con la base de datos arriba y las migraciones aplicadas:

```bash
cd api
npm run load                               # por comando
curl -X POST http://localhost:3000/load    # o por endpoint (API en marcha, sin token)
```

La carga es idempotente: repetirla no duplica datos. Devuelve un resumen con los registros
creados, actualizados e iguales, las filas rechazadas (con el motivo), los UPC repetidos
resueltos y los avisos. Con `data/productos.csv` da 112 productos, 5 categorías,
17 subcategorías y 5 filas rechazadas.

Crea los usuarios de prueba (contraseñas guardadas con hash, nunca en claro):

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin |
| `manager@prueba.local` | `Manager123!` | manager |

## API, Front y pruebas

Se documentan cuando existan (fases 2 a 6 del plan).

## Variables de entorno

`.env` está versionado a propósito, porque la prueba lo exige, y solo contiene valores
de prueba.

## Supuestos y decisiones

Ver `docs/design.md`.

## Uso de IA

Ver `ia/README.md`.
