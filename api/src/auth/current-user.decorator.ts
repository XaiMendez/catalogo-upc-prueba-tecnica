import { createParamDecorator, type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedRequest } from './authenticated-request';
import type { VerifiedToken } from './jwt';

/** Usuario autenticado por `AuthGuard`; solo se usa en rutas protegidas con `@Auth()`. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): VerifiedToken => {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) {
      throw new UnauthorizedException('Missing token');
    }
    return user;
  },
);
