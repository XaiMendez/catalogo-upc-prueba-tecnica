import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../../src/database/data-source-options';

const BASE_URL =
  process.env.DATABASE_URL ?? 'postgresql://prueba:prueba123@localhost:5432/productos_upc';

export interface TestDatabase {
  dataSource: DataSource;
  url: string;
  drop: () => Promise<void>;
}

/** Crea una base de datos vacía y con las migraciones aplicadas; `drop` la elimina. */
export async function createTestDatabase(name: string): Promise<TestDatabase> {
  const admin = new DataSource({ type: 'postgres', url: BASE_URL });
  await admin.initialize();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);

  const url = new URL(BASE_URL);
  url.pathname = `/${name}`;
  const dataSource = new DataSource(buildDataSourceOptions(url.toString()));
  await dataSource.initialize();
  await dataSource.runMigrations();

  return {
    dataSource,
    url: url.toString(),
    drop: async () => {
      await dataSource.destroy();
      await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await admin.destroy();
    },
  };
}
