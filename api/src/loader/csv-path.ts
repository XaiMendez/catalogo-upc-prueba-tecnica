import { join } from 'node:path';
import type { ConfigService } from '@nestjs/config';

/** El archivo se fija en el servidor: la carga nunca recibe una ruta desde el cliente. */
export function resolveCsvPath(config: ConfigService): string {
  return config.get<string>('CSV_PATH') ?? join(process.cwd(), '..', 'data', 'productos.csv');
}
