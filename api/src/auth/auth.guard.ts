import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthenticatedRequest } from './authenticated-request';
import { TokenError, verifyToken } from './jwt';
import { extractToken, secretsMatch, stripBodyToken } from './token-extractor';

/**
 * Autentica la petición. El token siempre se verifica con el JWT_SECRET del servidor:
 * si el cliente envía `X-Jwt-Secret` solo se comprueba que coincida, nunca se usa para firmar.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (request.user) {
      return true;
    }
    const secret = this.config.getOrThrow<string>('JWT_SECRET');

    const secretHeader = request.headers['x-jwt-secret'];
    if (secretHeader !== undefined) {
      if (typeof secretHeader !== 'string' || !secretsMatch(secretHeader, secret)) {
        throw new UnauthorizedException('Invalid JWT secret');
      }
    }

    const token = extractToken(request);
    if (!token) {
      throw new UnauthorizedException('Missing token');
    }
    stripBodyToken(request.body);

    try {
      request.user = verifyToken(token, secret);
    } catch (error) {
      if (error instanceof TokenError) {
        // El motivo exacto (firma, expiración, formato) no se expone al cliente.
        throw new UnauthorizedException('Invalid or expired token');
      }
      throw error;
    }
    return true;
  }
}
