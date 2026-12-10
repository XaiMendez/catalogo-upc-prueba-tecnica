# Registro de IA: Front (Next.js)

**Herramienta:** Claude (Anthropic).

## Qué se pidió

El Front de la prueba: login y logout, listado, detalle, formulario de crear y editar, eliminar con
confirmación, y vista restringida para el rol manager.

## Qué se aceptó

- Next.js 15 con App Router y TypeScript estricto; un único cliente HTTP en `src/lib/api.ts` que
  siempre envía `X-Jwt-Secret` y pone el token en `Authorization` (GET) o en el body (escritura).
- Sesión en `localStorage` mediante un contexto (`AuthProvider`); el cliente cierra la sesión solo
  ante un 401 de la API. El rol decodificado del token solo adapta la interfaz: los permisos reales
  los aplica la API.
- Formulario accesible (etiquetas asociadas, errores enlazados con `aria-describedby`), UPC
  repetido revisado en el listado completo antes de enviar (HU-02.5) y selects dependientes (HU-E3).
- Estilos con CSS simple, sin librerías de UI, para no sumar dependencias.

## Qué se modificó

- Eliminar usa `DELETE /products/:id` con el token en el body (HU-02.9) en lugar de `GET
  /products/:id/delete`: un enlace del navegador no puede enviar los headers `Authorization` ni
  `X-Jwt-Secret`. La API mantiene ambas rutas.
- Next solo lee el `.env` de `web/`; `next.config.ts` carga el `.env` de la raíz para no duplicar
  variables.

## Qué se descartó

- Tailwind y librerías de componentes: más dependencias para una interfaz pequeña.
- Pruebas unitarias del Front: las reglas de negocio y la autenticación (HU-E1) se cubren en la API.

## Qué no se pudo verificar al escribirlo

El entorno de trabajo no tenía red para instalar dependencias, así que el Front se revisó con el
formateador y un análisis de sintaxis, y se compila y prueba a mano en la máquina del autor.

Después, en la máquina del autor, `npm run lint`, `format:check` y `build` del Front pasaron sin errores.
