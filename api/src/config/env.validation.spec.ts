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

  it('rechaza un JWT_SECRET demasiado corto', () => {
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'corto' })).toThrow('JWT_SECRET');
  });

  it('rechaza una configuración sin DATABASE_URL', () => {
    const incompleta: Record<string, unknown> = { ...valid };
    delete incompleta.DATABASE_URL;
    expect(() => validateEnv(incompleta)).toThrow('DATABASE_URL');
  });
});
