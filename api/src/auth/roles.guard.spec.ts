import { type ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '../users/user.entity';
import type { AuthenticatedRequest } from './authenticated-request';
import { RolesGuard } from './roles.guard';

function run(required: UserRole[] | undefined, role?: UserRole): boolean {
  const reflector = {
    getAllAndOverride: () => required,
  } as unknown as Reflector;
  const request: Partial<AuthenticatedRequest> = role
    ? { user: { sub: 1, username: 'u', role, iat: 0, exp: 1 } }
    : {};
  const context = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return new RolesGuard(reflector).canActivate(context);
}

describe('RolesGuard', () => {
  it('permite cualquier usuario autenticado si la ruta no declara roles', () => {
    expect(run(undefined, 'manager')).toBe(true);
    expect(run([], 'manager')).toBe(true);
  });

  it('permite el acceso cuando el rol está en la lista', () => {
    expect(run(['admin'], 'admin')).toBe(true);
    expect(run(['admin', 'manager'], 'manager')).toBe(true);
  });

  it('responde 403 cuando el rol no alcanza', () => {
    expect(() => run(['admin'], 'manager')).toThrow(ForbiddenException);
  });

  it('responde 401 si se exige rol pero no hay usuario autenticado', () => {
    expect(() => run(['admin'])).toThrow(UnauthorizedException);
  });
});
