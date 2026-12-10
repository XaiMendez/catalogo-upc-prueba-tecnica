# Solicitudes a la IA (resumen)

**Herramienta:** Claude (Anthropic), en una conversación de trabajo por fases. Aquí se resumen, con redacción
formal, las solicitudes del autor y para qué sirvió cada una. Los mensajes originales eran informales y no se
reproducen textualmente. Los registros `01` a `06` explican, fase por fase, qué se aceptó, qué se modificó y qué
se descartó.

**Alcance de este archivo.** Los primeros mensajes de la sesión (arranque del proyecto, cargador del CSV
y autenticación) se resumieron al reiniciarse el contexto de la conversación y no se conservan
textualmente. Su resumen está en `01-bootstrap.md`, `02-loader.md` y `03-auth-and-products.md`. Aquí solo
se incluye lo que se conserva, sin reconstruir nada de memoria.

## Reglas de trabajo que se dieron a Claude

Se fijaron al principio y se repitieron cuando hizo falta:

- Ir paso a paso, con una rama por tarea y el flujo ramas → `develop` (PR con merge commit) → `main`.
- Commits en inglés, con Conventional Commits y mensajes que describan lo que hace cada cambio
  (el enunciado pide mensajes claros).
- Los comandos de git y de GitHub los ejecuta el autor, y Claude no los lanza por su cuenta.
- Por cada rama: comandos, mensajes de commit y título y descripción del PR.

## Prioridad y tiempo

El límite de entrega era las 10 p. m. y el trabajo empezó por la tarde. El plan inicial
(`ia/planes/plan-inicial.md`) ordena las fases con lo obligatorio primero y deja los extras
(`/health`, healthcheck) para la fase 6, «Cierre». Cada fase tiene un criterio de «hecha cuando»
medible (por ejemplo, el cargador da 112 productos y 5 filas rechazadas, y la segunda corrida es idéntica).

El historial de git refleja ese orden. Hora local del primer commit de cada bloque:

| Hora | Bloque | Tipo |
|---|---|---|
| 16:53 | Andamiaje de la API (NestJS con TypeScript estricto y lint) | Obligatorio |
| 17:30 | Cargador del CSV (HU-01) | Obligatorio |
| 17:47 | Autenticación con JWT HS256 (HU-03) | Obligatorio |
| 18:15 | CRUD de productos con reglas de negocio (HU-02) | Obligatorio |
| 18:45 | Front: login, logout y rutas protegidas (HU-02 a HU-04) | Obligatorio |
| 19:06 | `/health` y contenedor de la API con healthcheck (HU-E2) | Extra |

Con ese orden, cuando se pidió el extra de `/health` las cuatro historias obligatorias ya estaban
implementadas. Las pruebas (HU-E1) se escribieron con cada fase, y los selects dependientes
(HU-E3) se hicieron dentro del formulario del front.

## Fase 3: integración y revisión contra lo solicitado

| Solicitud (resumen) | Resultado |
|---|---|
| Consultar si el tiempo restante (eran las 6 p. m., con entrega a las 10 p. m.) alcanzaba para terminar | Se ordenó el trabajo por prioridad: primero lo obligatorio (HU-01 a HU-04) y los extras al final. Ver «Prioridad y tiempo» |
| Integrar `develop` en `main` antes de empezar el front | La API quedó integrada en `main` antes de empezar el front |
| Revisar el avance contra el enunciado, la estructura del código y la alineación de la documentación antes de continuar con el front | Ajuste de la documentación al estado real: commit `docs: align README, design note and AI log with the implemented API` |

Además se pegó la salida de `curl` del login, con las respuestas `accessToken` y `token` de las dos
versiones. Al releer el PDF, Claude detectó que la primera versión (POST, campo `token`, expiración,
401 genérico) no coincidía con lo pedido (GET, `{ accessToken }`, sin expiración y mensajes de 401
específicos). Se corrigió en el commit `fix(auth): align login with the spec`.

## Fase 4: front (Next.js)

| Solicitud (resumen) | Resultado |
|---|---|
| Validar la edición y la eliminación de productos (la eliminación debe pedir confirmación) y recordar las credenciales del usuario manager | Se comprobó el criterio HU-02.8 (la eliminación pide confirmación) y se recordaron las credenciales de prueba |
| Confirmar si la edición también requiere confirmación | Se aclaró, según el PDF, que solo eliminar pide confirmación |

Salida de terminal pegada: `npm run lint y npm run build`, escrito con la «y» del español, falló. Claude lo
corrigió a `npm run lint && npm run build`.

## Fase 5: `/health` y Docker

Solicitud: implementar `/health` (HU-E2), como extra, e incluir el healthcheck de la API en `docker-compose.yml`.

También se pegó la salida de un `git switch develop && git pull` bloqueado por cambios locales
(`README.md` y `ia/README.md`). Claude propuso `git stash push -u`, cambiar de rama y `git stash pop`.

## Fase 6: revisión final, Postman y entorno limpio

| Solicitud (resumen) | Resultado |
|---|---|
| Validar todo el repositorio contra lo solicitado antes de la entrega | Tres desviaciones del enunciado confirmadas y documentadas, y limpieza de los `.gitkeep` |
| Valorar si añadir Swagger o una colección de Postman para documentar la API | El PDF no pide Swagger y solo menciona Postman como cliente HTTP; se decidió no añadir Swagger |
| Añadir la colección de Postman | Colección de Postman sin dependencias nuevas (`docs/postman/`) |
| Probar el front y la colección en un navegador real | Recorrido del front en Chrome y colección ejecutada contra la API real; dos fallos de la colección corregidos |
| Preparar un entorno limpio para probar el proyecto como lo haría el evaluador | Prueba desde un clon limpio, que destapó el paso de migraciones omitido en las instrucciones |
| Proponer mejorar el README en lugar de cambiar el código para el orden de migración y carga | Se aceptó: el README primero (aviso del orden y tabla de problemas comunes) |

Salida de terminal pegada en esta fase: `npm run load` en un clon limpio falló con
`relation "categories" does not exist`. Faltaba `npm run migration:run`. Se añadió al README un aviso
sobre el orden y una tabla de problemas comunes.

## Extractos de decisiones

Resumen de lo que Claude respondió y de lo que el autor decidió:

- **Login:** Claude propuso corregirlo tras releer el PDF. El autor aceptó y se hizo en un commit propio.
- **Desviaciones del PDF:** Claude las listó con sus riesgos (contraseñas con hash, `X-Jwt-Secret`
  validado, carga que rechaza 5 filas inválidas). El autor las mantuvo y quedaron en `docs/design.md`.
- **Swagger:** Claude lo desaconsejó (no lo pide el PDF, añade una dependencia y el `token` en el body
  encaja mal). Quedó en «Con más tiempo».
- **Paginación:** Claude recomendó hacerla solo en el front, porque el PDF pide que `GET /products`
  liste todo y el front necesita la lista completa para el UPC repetido. Se dejó como mejora opcional.
- **Ejecución de la colección:** al correrla contra la API real aparecieron dos fallos propios (el token
  del manager pisaba el del admin y `productId` empezaba en un id inexistente). Se corrigieron antes de
  entregar.
