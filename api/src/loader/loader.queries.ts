import type { EntityManager } from 'typeorm';
import type { LoadedRow } from './types';

const PRODUCT_COLUMNS = [
  'source_id',
  'upc_description',
  'category_code',
  'subcategory_code',
  'date_added',
  'updated_date',
  'added_by',
  'modified_by',
];

export async function insertCategories(manager: EntityManager, codes: string[]): Promise<number> {
  const rows: unknown[] = await manager.query(
    `INSERT INTO categories (code)
     SELECT unnest($1::text[])
     ON CONFLICT (code) DO NOTHING
     RETURNING code`,
    [codes],
  );
  return rows.length;
}

export async function insertSubcategories(
  manager: EntityManager,
  subcategories: { code: string; categoryCode: string }[],
): Promise<number> {
  const rows: unknown[] = await manager.query(
    `INSERT INTO subcategories (code, category_code)
     SELECT * FROM unnest($1::text[], $2::text[])
     ON CONFLICT (code) DO NOTHING
     RETURNING code`,
    [subcategories.map((s) => s.code), subcategories.map((s) => s.categoryCode)],
  );
  return rows.length;
}

/**
 * Upsert por UPC. Solo actualiza cuando algún dato cambió, así una segunda ejecución
 * no modifica nada y `xmax = 0` distingue las filas nuevas de las actualizadas.
 */
export async function upsertProducts(
  manager: EntityManager,
  products: LoadedRow[],
): Promise<{ inserted: number; updated: number; unchanged: number }> {
  const changed = PRODUCT_COLUMNS.map((column) => `products.${column}`).join(', ');
  const incoming = PRODUCT_COLUMNS.map((column) => `EXCLUDED.${column}`).join(', ');
  const assignments = PRODUCT_COLUMNS.map((column) => `${column} = EXCLUDED.${column}`).join(', ');

  const rows: { inserted: boolean }[] = await manager.query(
    `INSERT INTO products (source_id, upc_code, upc_description, category_code,
                           subcategory_code, date_added, updated_date, added_by, modified_by)
     SELECT * FROM unnest($1::int[], $2::bigint[], $3::text[], $4::text[], $5::text[],
                          $6::timestamptz[], $7::timestamptz[], $8::text[], $9::text[])
     ON CONFLICT (upc_code) DO UPDATE SET ${assignments}
     WHERE (${changed}) IS DISTINCT FROM (${incoming})
     RETURNING (xmax = 0) AS inserted`,
    [
      products.map((p) => p.sourceId),
      products.map((p) => p.upcCode),
      products.map((p) => p.upcDescription),
      products.map((p) => p.categoryCode),
      products.map((p) => p.subcategoryCode),
      products.map((p) => p.dateAdded.toISOString()),
      products.map((p) => p.updatedDate.toISOString()),
      products.map((p) => p.addedBy),
      products.map((p) => p.modifiedBy),
    ],
  );
  const inserted = rows.filter((row) => row.inserted).length;
  const updated = rows.length - inserted;
  return { inserted, updated, unchanged: products.length - rows.length };
}

/** No pisa usuarios existentes: la contraseña ya guardada se conserva. */
export async function insertUsers(
  manager: EntityManager,
  users: { username: string; passwordHash: string; role: string }[],
): Promise<number> {
  const rows: unknown[] = await manager.query(
    `INSERT INTO users (username, password_hash, role)
     SELECT * FROM unnest($1::text[], $2::text[], $3::text[])
     ON CONFLICT (username) DO NOTHING
     RETURNING username`,
    [users.map((u) => u.username), users.map((u) => u.passwordHash), users.map((u) => u.role)],
  );
  return rows.length;
}
