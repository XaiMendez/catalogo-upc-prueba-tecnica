# Registro de IA: health y contenedor de la API

**Herramienta:** Claude (Anthropic).

## Qué se pidió

Un endpoint `/health` con el estado de la API y de la base de datos (HU-E2), usado como
healthcheck en `docker-compose.yml`.

## Qué se aceptó

- Implementarlo con un `SELECT 1` y un tope de 2 segundos, sin `@nestjs/terminus`: una
  dependencia más para una sola comprobación.
- Responder 503 cuando la base falla (así el healthcheck de Docker lo marca como `unhealthy`) y
  no exponer el motivo del fallo, porque el endpoint es público.
- Un servicio `api` en el compose bajo el perfil `app`, para que `docker compose up -d` siga
  levantando solo la base de datos y no choque con la API local en el puerto 3000.

## Qué se modificó

- El contenedor no incluye `ts-node`, así que las migraciones no se pueden correr con el CLI
  de TypeORM. Se añadió `RUN_MIGRATIONS`, que las aplica al arrancar con las clases compiladas.
- La carga inicial en el contenedor se hace con `POST /load`, leyendo el CSV montado en `/data`.

## Qué se descartó

- Proteger `/health` con token: el healthcheck de Docker no puede enviarlo.
- Un job de CI que construya la imagen: no se pudo probar localmente a tiempo.

## Qué no se pudo verificar al escribirlo

El entorno de trabajo no tenía Docker, así que la imagen y el servicio del compose se revisaron
solo por lectura. `/health` se probó con pruebas unitarias y e2e contra PostgreSQL real.

Después se ejecutó la suite e2e completa contra PostgreSQL real (7 suites, 57 tests, todas en verde).
