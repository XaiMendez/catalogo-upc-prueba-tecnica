import type { DataSource } from 'typeorm';
import { DATABASE_TIMEOUT_MS, HealthService } from './health.service';

const serviceWith = (query: () => Promise<unknown>): HealthService =>
  new HealthService({ query } as unknown as DataSource);

describe('HealthService', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('reporta ok cuando la base responde', async () => {
    const report = await serviceWith(() => Promise.resolve([{ '?column?': 1 }])).check();

    expect(report.status).toBe('ok');
    expect(report.database.status).toBe('up');
    expect(report.database.latencyMs).toBeGreaterThanOrEqual(0);
    expect(report.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(new Date(report.timestamp).toISOString()).toBe(report.timestamp);
  });

  it('reporta error cuando la consulta falla, sin exponer el motivo', async () => {
    const report = await serviceWith(() =>
      Promise.reject(new Error('password authentication failed for user "prueba"')),
    ).check();

    expect(report.status).toBe('error');
    expect(report.database).toEqual({ status: 'down' });
    expect(JSON.stringify(report)).not.toContain('password');
  });

  it('reporta error cuando la base no responde a tiempo', async () => {
    jest.useFakeTimers();
    const pending = serviceWith(() => new Promise(() => undefined)).check();

    await jest.advanceTimersByTimeAsync(DATABASE_TIMEOUT_MS);

    await expect(pending).resolves.toMatchObject({
      status: 'error',
      database: { status: 'down' },
    });
  });
});
