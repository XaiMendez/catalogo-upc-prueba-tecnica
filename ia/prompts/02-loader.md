# Registro de IA: cargador del CSV

**Herramienta:** Claude (Anthropic).

## Qué se pidió

Un cargador del CSV idempotente, con resumen, que además cree los usuarios de prueba.

## Qué se aceptó

- Separar el análisis del archivo (`csv-parser`, `date-parser`, `row-normalizer`,
  `prepare-load`) de la persistencia, para probar las reglas sin base de datos.
- Calcular los resultados esperados con un script independiente (`scripts/expected-counts.py`)
  y comparar contra el cargador: 112 productos, 5 categorías, 17 subcategorías y 5 rechazos.
- Upsert por UPC con `INSERT ... ON CONFLICT` sobre `unnest`, en una sola transacción, que solo
  actualiza si algo cambió; así la segunda ejecución da 0 insertados y 0 actualizados.

## Qué se modificó

- Contraseñas: se propuso bcrypt y se cambió a `scrypt` de `node:crypto`, para no añadir
  dependencias que el entorno de desarrollo no podía instalar.
- Un UPC de 11 dígitos (`10433218194`) se rellena con cero a la izquierda antes de deduplicar.
- El CI falló en `format:check`; se corrigió con Prettier y se confirmó el resultado en el CI.

## Qué se descartó

- Cargar tal cual las 5 filas inválidas del CSV: violan el UPC de 12 dígitos, los campos
  obligatorios o la regla subcategoría-categoría. Se rechazan con motivo y se documenta en
  `docs/design.md`; es una desviación consciente del criterio HU-01.3.
