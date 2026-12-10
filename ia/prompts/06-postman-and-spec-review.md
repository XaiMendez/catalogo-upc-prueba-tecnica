# Registro de IA: colección de Postman y revisión contra el PDF

**Herramienta:** Claude (Anthropic).

## Qué se pidió

Antes de la entrega: revisar el repositorio contra el PDF de la prueba y el paquete original, y
añadir una colección de Postman para que el evaluador pueda probar la API sin escribir peticiones.

## Qué se aceptó

- Una colección Postman v2.1 (`docs/postman/catalogo-upc.postman_collection.json`) sin
  dependencias nuevas: login de admin y manager con la captura automática del token,
  CRUD de productos, categorías, `/load` y `/health`, y casos de error (400, 401, 404).
- Un script previo a cada petición que añade `X-Jwt-Secret`; el token va como Bearer en los GET y en
  el body (`token`) al crear, editar y eliminar, como pide el PDF.
- La revisión confirmó que los endpoints, los permisos por rol, el `.env` versionado, la carpeta `ia/`
  y las secciones del README cumplen el PDF. Se eliminaron los `.gitkeep` que ya no hacían falta.

## Qué se modificó

- La colección usa variables (`baseUrl`, `jwtSecret`, `token`, `productId`) para que se pueda apuntar
  a otro servidor sin editar cada petición.

## Qué se descartó

- Swagger (`@nestjs/swagger`): el PDF no lo pide, añade una dependencia y el campo `token` en el body
  no se describe bien sin trabajo extra en los DTOs. Queda en «Con más tiempo» de `docs/design.md`.
- Cambiar las tres desviaciones del PDF (contraseñas con hash, `X-Jwt-Secret` validado, carga que rechaza
  filas inválidas): la revisión las confirmó como decisiones conscientes y están justificadas en
  `docs/design.md`.

## Qué se corrigió tras ejecutarla

Se ejecutaron las 19 peticiones de la colección, en orden, contra la API real desde el navegador
(no se importó en Postman). Esa ejecución destapó dos fallos de la primera versión, que se corrigieron:

- *Login manager* sobrescribía el token del admin y las peticiones de escritura siguientes daban 403.
  Ahora solo guarda `managerToken`, y una petición nueva comprueba el 403 del manager.
- `productId` empezaba en `1`, un id que no existe en la base. Ahora lo guarda *Listar productos*.

Además, *Eliminar* hace un `DELETE` real (200) y la ruta `GET /products/:id/delete` se prueba sobre el
id ya eliminado (404). Tras los cambios, las 19 peticiones dieron el código esperado.

## Qué no se pudo verificar

La importación en la aplicación de Postman o Insomnia.
