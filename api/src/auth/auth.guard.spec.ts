import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { AuthenticatedRequest } from './authenticated-request';
import { AuthGuard } from './auth.guard';
import { signToken } from './jwt';

const SECRET = 'secreto-de-prueba-1234567890';
const PAYLOAD = { sub: 1, username: 'admin@prueba.local', role: 'admin' } as const;

function contextFor(request: Partial<AuthenticatedRequest>): ExecutionContext {
  return { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
}

const guard = new AuthGuard({ getOrThrow: () => SECRET } as unknown as ConfigService);

function run(request: Partial<AuthenticatedRequest>): boolean {
  return guard.canActivate(contextFor(request));
}

describe('AuthGuard', () => {
  it('permite el acceso con un Bearer válido y deja el usuario en la petición', () => {
    const request = {
      headers: { authorization: `Bearer ${signToken(PAYLOAD, SECRET, 600)}` },
    } as Partial<AuthenticatedRequest>;

    expect(run(request)).toBe(true);
    expect(request.user).toMatchObject(PAYLOAD);
  });

  it('acepta el token en body.token y lo quita del cuerpo', () => {
    const request = {
      headers: {},
      body: { token: signToken(PAYLOAD, SECRET, 600), name: 'Leche' },
    } as Partial<AuthenticatedRequest>;

    expect(run(request)).toBe(true);
    expect(request.body).toEqual({ name: 'Leche' });
  });

  it('acepta X-Jwt-Secret cuando coincide con el del servidor', () => {
    const headers = {
      authorization: `Bearer ${signToken(PAYLOAD, SECRET, 600)}`,
      'x-jwt-secret': SECRET,
    };
    expect(run({ headers })).toBe(true);
  });

  it('rechaza un X-Jwt-Secret distinto aunque el token sea válido', () => {
    const headers = {
      authorization: `Bearer ${signToken(PAYLOAD, SECRET, 600)}`,
      'x-jwt-secret': 'otro-secreto-distinto-123',
    };
    expect(() => run({ headers })).toThrow('Invalid JWT secret');
  });

  it('nunca usa X-Jwt-Secret para verificar: un token firmado con el secreto del cliente falla', () => {
    const clientSecret = 'secreto-del-atacante-123456';
    const headers = {
      authorization: `Bearer ${signToken(PAYLOAD, clientSecret, 600)}`,
      'x-jwt-secret': clientSecret,
    };
    expect(() => run({ headers })).toThrow(UnauthorizedException);
  });

  it('rechaza una petición sin token', () => {
    expect(() => run({ headers: {} })).toThrow('Missing token');
  });

  it('rechaza un token vencido o manipulado con el mismo mensaje genérico', () => {
    const expired = signToken(PAYLOAD, SECRET, 60, Math.floor(Date.now() / 1000) - 600);
    const tampered = `${signToken(PAYLOAD, SECRET, 600).slice(0, -3)}abc`;

    for (const token of [expired, tampered]) {
      expect(() => run({ headers: { authorization: `Bearer ${token}` } })).toThrow(
        'Invalid or expired token',
      );
    }
  });
});
