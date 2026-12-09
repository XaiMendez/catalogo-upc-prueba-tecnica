import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DataSource } from 'typeorm';
import { LoaderService } from '../src/loader/loader.service';
import { verifyPassword } from '../src/users/password-hasher';
import { createTestDatabase, type TestDatabase } from './support/test-database';

// Valores esperados calculados con scripts/expected-counts.py a partir del CSV original.
const CSV = readFileSync(join(__dirname, '..', '..', 'data', 'productos.csv'), 'utf-8');

describe('carga inicial contra PostgreSQL real', () => {
  let testDatabase: TestDatabase;
  let db: DataSource;
  let loader: LoaderService;

  async function count(table: string): Promise<number> {
    const rows: { total: number }[] = await db.query(`SELECT count(*)::int AS total FROM ${table}`);
    return rows[0].total;
  }

  beforeAll(async () => {
    testDatabase = await createTestDatabase('productos_upc_test_loader');
    db = testDatabase.dataSource;
    loader = new LoaderService(db);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  it('en la primera ejecución carga 112 productos, 5 categorías y 17 subcategorías', async () => {
    const summary = await loader.load(CSV);

    expect(summary.totalRows).toBe(120);
    expect(summary.categories.created).toBe(5);
    expect(summary.subcategories.created).toBe(17);
    expect(summary.products).toEqual({ inserted: 112, updated: 0, unchanged: 0 });
    expect(summary.users.created).toBe(2);
    expect(summary.rejected.map((row) => row.sourceId).sort()).toEqual([
      '104',
      '105',
      '112',
      '113',
      '114',
    ]);
    expect(summary.duplicates).toHaveLength(3);

    expect(await count('categories')).toBe(5);
    expect(await count('subcategories')).toBe(17);
    expect(await count('products')).toBe(112);
    expect(await count('users')).toBe(2);
  });

  it('en la segunda ejecución no duplica ni modifica nada', async () => {
    const summary = await loader.load(CSV);

    expect(summary.categories.created).toBe(0);
    expect(summary.subcategories.created).toBe(0);
    expect(summary.products).toEqual({ inserted: 0, updated: 0, unchanged: 112 });
    expect(summary.users.created).toBe(0);

    expect(await count('categories')).toBe(5);
    expect(await count('subcategories')).toBe(17);
    expect(await count('products')).toBe(112);
    expect(await count('users')).toBe(2);
  });

  it('conserva el producto más reciente cuando se repite un UPC (Ids 9 y 101)', async () => {
    const rows: { source_id: number; upc_description: string }[] = await db.query(
      `SELECT source_id, upc_description FROM products WHERE upc_code = 731135748917`,
    );
    expect(rows).toEqual([{ source_id: 101, upc_description: 'Jugo de Naranja Natural 1L' }]);
  });

  it('guarda el UPC de 11 dígitos con su cero inicial como número (Ids 102 y 103)', async () => {
    const rows: { source_id: number }[] = await db.query(
      `SELECT source_id FROM products WHERE upc_code = 10433218194`,
    );
    expect(rows).toEqual([{ source_id: 102 }]);
  });

  it('crea los usuarios admin y manager con contraseña con hash', async () => {
    const users: { username: string; role: string; password_hash: string }[] = await db.query(
      `SELECT username, role, password_hash FROM users ORDER BY username`,
    );
    expect(users.map(({ username, role }) => ({ username, role }))).toEqual([
      { username: 'admin@prueba.local', role: 'admin' },
      { username: 'manager@prueba.local', role: 'manager' },
    ]);
    await expect(verifyPassword('Admin123!', users[0].password_hash)).resolves.toBe(true);
    await expect(verifyPassword('Manager123!', users[1].password_hash)).resolves.toBe(true);
    await expect(verifyPassword('otra', users[0].password_hash)).resolves.toBe(false);
  });
});
