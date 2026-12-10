import { validateEnv } from './env.validation';

const valid = {
  NODE_ENV: 'test',
  API_PORT: '3000',
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_SECRET: 'un-secreto-de-prueba-largo',
  EXPOSE_ERROR_DETAILS: 'true',
};

describe('validateEnv', () => {
  it('acepta una configuración completa y convierte el puerto a número', () => {
    expect(validateEnv(valid).API_PORT).toBe(3000);
  });

  it('acepta JWT_EXPIRES_IN_SECONDS opcional y lo convierte a número', () => {
    expect(validateEnv(valid).JWT_EXPIRES_IN_SECONDS).toBeUndefined();
    expect(validateEnv({ ...valid, JWT_EXPIRES_IN_SECONDS: '900' }).JWT_EXPIRES_IN_SECONDS).toBe(
      900,
    );
  });

  it('rechaza una expiración menor a 60 segundos', () => {
    expect(() => validateEnv({ ...valid, JWT_EXPIRES_IN_SECONDS: '10' })).toThrow(
      'JWT_EXPIRES_IN_SECONDS',
    );
  });

  it('acepta RUN_MIGRATIONS opcional y rechaza valores que no son true o false', () => {
    expect(validateEnv({ ...valid, RUN_MIGRATIONS: 'true' }).RUN_MIGRATIONS).toBe('true');
    expect(() => validateEnv({ ...valid, RUN_MIGRATIONS: 'si' })).toThrow('RUN_MIGRATIONS');
  });

  it('rechaza un JWT_SECRET demasiado corto', () => {
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'corto' })).toThrow('JWT_SECRET');
  });

  it('rechaza una configuración sin DATABASE_URL', () => {
    const incompleta: Record<string, unknown> = { ...valid };
    delete incompleta.DATABASE_URL;
    expect(() => validateEnv(incompleta)).toThrow('DATABASE_URL');
  });
});
