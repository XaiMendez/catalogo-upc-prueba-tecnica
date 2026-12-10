import { type ArgumentsHost, BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { QueryFailedError } from 'typeorm';
import { AllExceptionsFilter } from './all-exceptions.filter';

function run(
  exception: unknown,
  expose: 'true' | 'false',
): { status: number; body: Record<string, unknown> } {
  const result = { status: 0, body: {} as Record<string, unknown> };
  const response = {
    status(code: number) {
      result.status = code;
      return this;
    },
    json(body: Record<string, unknown>) {
      result.body = body;
    },
  };
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ path: '/auth/login', url: '/auth/login?password=secreta' }),
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;
  const config = { get: () => expose } as unknown as ConfigService;
  new AllExceptionsFilter(config).catch(exception, host);
  return result;
}

describe('AllExceptionsFilter', () => {
  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('conserva status y mensaje de una excepción HTTP', () => {
    const { status, body } = run(new NotFoundException('Product 9 not found'), 'true');

    expect(status).toBe(404);
    expect(body).toMatchObject({
      statusCode: 404,
      message: 'Product 9 not found',
      error: 'Not Found',
    });
    expect(body.detail).toBeUndefined();
  });

  it('conserva la lista de mensajes de validación', () => {
    const { body } = run(new BadRequestException(['upcCode is required']), 'false');
    expect(body.message).toEqual(['upcCode is required']);
  });

  it('no incluye la query string (contiene la contraseña) en path', () => {
    const { body } = run(new NotFoundException(), 'true');
    expect(body.path).toBe('/auth/login');
    expect(JSON.stringify(body)).not.toContain('secreta');
  });

  it('en un error inesperado responde 500 con el detalle técnico si está activado', () => {
    const { status, body } = run(new Error('boom'), 'true');

    expect(status).toBe(500);
    expect(body).toMatchObject({ message: 'Internal server error', detail: 'Error: boom' });
    expect(typeof body.timestamp).toBe('string');
  });

  it('incluye el detalle de PostgreSQL en errores de consulta', () => {
    const error = new QueryFailedError('INSERT ...', [], new Error('duplicate key'));
    (error.driverError as { detail?: string }).detail = 'Key (upc_code)=(1) already exists.';

    expect(run(error, 'true').body.detail).toContain('Key (upc_code)=(1) already exists.');
  });

  it('oculta el detalle técnico cuando EXPOSE_ERROR_DETAILS es false', () => {
    const { status, body } = run(new Error('boom'), 'false');

    expect(status).toBe(500);
    expect(body.detail).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain('boom');
  });
});
