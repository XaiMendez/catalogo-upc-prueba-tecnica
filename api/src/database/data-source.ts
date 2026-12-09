import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './data-source-options';

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error('DATABASE_URL no está definida');
}

// Lo usa la CLI de TypeORM para ejecutar y revertir migraciones.
export default new DataSource(buildDataSourceOptions(url));
