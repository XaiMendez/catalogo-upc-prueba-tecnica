import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export const DATABASE_TIMEOUT_MS = 2000;

export interface HealthReport {
  status: 'ok' | 'error';
  timestamp: string;
  uptimeSeconds: number;
  database: { status: 'up' | 'down'; latencyMs?: number };
}

@Injectable()
export class HealthService {
  constructor(private readonly dataSource: DataSource) {}

  /** Estado de la API y de la conexión a la base de datos; nunca lanza, solo reporta. */
  async check(): Promise<HealthReport> {
    const database = await this.pingDatabase();
    return {
      status: database.status === 'up' ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      database,
    };
  }

  /** Un `SELECT 1` con tope de tiempo: una base colgada cuenta como caída. */
  private async pingDatabase(): Promise<HealthReport['database']> {
    const started = Date.now();
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.dataSource.query('SELECT 1'),
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => reject(new Error('timeout')), DATABASE_TIMEOUT_MS);
        }),
      ]);
      return { status: 'up', latencyMs: Date.now() - started };
    } catch {
      // El motivo no se expone: este endpoint es público.
      return { status: 'down' };
    } finally {
      clearTimeout(timer);
    }
  }
}
