import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../src/database/data-source-options';

const TEST_DATABASE = 'productos_upc_test';
const BASE_URL =
  process.env.DATABASE_URL ?? 'postgresql://prueba:prueba123@localhost:5432/productos_upc';

// Códigos de error de PostgreSQL, tomados de la documentación oficial.
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';
const CHECK_VIOLATION = '23514';

function urlFor(database: string): string {
  const url = new URL(BASE_URL);
  url.pathname = `/${database}`;
  return url.toString();
}

describe('esquema de la base de datos (PostgreSQL real)', () => {
  let admin: DataSource;
  let db: DataSource;

  function insertProduct(upc: string, category: string, subcategory: string): Promise<unknown> {
    return db.query(
      `INSERT INTO products
         (upc_code, category_code, subcategory_code, date_added, updated_date, added_by, modified_by)
       VALUES ($1, $2, $3, now(), now(), 'tester', 'tester')`,
      [upc, category, subcategory],
    );
  }

  async function listTables(): Promise<string[]> {
    const rows: { table_name: string }[] = await db.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name <> 'migrations'
       ORDER BY table_name`,
    );
    return rows.map((row) => row.table_name);
  }

  beforeAll(async () => {
    admin = new DataSource({ type: 'postgres', url: BASE_URL });
    await admin.initialize();
    await admin.query(`DROP DATABASE IF EXISTS ${TEST_DATABASE} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${TEST_DATABASE}`);
    db = new DataSource(buildDataSourceOptions(urlFor(TEST_DATABASE)));
    await db.initialize();
    await db.runMigrations();
    await db.query(`INSERT INTO categories (code) VALUES ('BEB'), ('LAC')`);
    await db.query(
      `INSERT INTO subcategories (code, category_code) VALUES ('BEB-JUG', 'BEB'), ('LAC-LEC', 'LAC')`,
    );
  });

  afterAll(async () => {
    await db.destroy();
    await admin.query(`DROP DATABASE IF EXISTS ${TEST_DATABASE} WITH (FORCE)`);
    await admin.destroy();
  });

  it('crea las cuatro tablas del modelo', async () => {
    expect(await listTables()).toEqual(['categories', 'products', 'subcategories', 'users']);
  });

  it('rechaza un UPC repetido', async () => {
    await insertProduct('795106933306', 'BEB', 'BEB-JUG');
    await expect(insertProduct('795106933306', 'BEB', 'BEB-JUG')).rejects.toMatchObject({
      driverError: { code: UNIQUE_VIOLATION },
    });
  });

  it('rechaza una subcategoría que no pertenece a la categoría (Id 112 del CSV)', async () => {
    await expect(insertProduct('166978480180', 'BEB', 'LAC-LEC')).rejects.toMatchObject({
      driverError: { code: FOREIGN_KEY_VIOLATION },
    });
  });

  it('rechaza un UPC de más de 12 dígitos', async () => {
    await expect(insertProduct('1000000000000', 'BEB', 'BEB-JUG')).rejects.toMatchObject({
      driverError: { code: CHECK_VIOLATION },
    });
  });

  it('acepta el UPC máximo de 12 dígitos', async () => {
    await expect(insertProduct('999999999999', 'LAC', 'LAC-LEC')).resolves.toBeDefined();
  });

  it('rechaza un rol distinto de admin o manager', async () => {
    await expect(
      db.query(`INSERT INTO users (username, password_hash, role) VALUES ('a@b', 'h', 'root')`),
    ).rejects.toMatchObject({ driverError: { code: CHECK_VIOLATION } });
  });

  it('rechaza un nombre de usuario repetido', async () => {
    await db.query(
      `INSERT INTO users (username, password_hash, role) VALUES ('u@b', 'h', 'admin')`,
    );
    await expect(
      db.query(`INSERT INTO users (username, password_hash, role) VALUES ('u@b', 'h', 'manager')`),
    ).rejects.toMatchObject({ driverError: { code: UNIQUE_VIOLATION } });
  });

  it('revierte la migración y la vuelve a aplicar', async () => {
    await db.undoLastMigration();
    expect(await listTables()).toEqual([]);
    await db.runMigrations();
    expect(await listTables()).toEqual(['categories', 'products', 'subcategories', 'users']);
  });
});
