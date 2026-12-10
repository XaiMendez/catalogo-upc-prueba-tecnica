import { createHash, timingSafeEqual } from 'node:crypto';

export interface TokenSource {
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

const BEARER = /^Bearer\s+(\S+)$/i;

/** Lee el token de `Authorization: Bearer <token>` o, si no viene, de `body.token`. */
export function extractToken(source: TokenSource): string | undefined {
  const authorization = source.headers.authorization;
  const match = typeof authorization === 'string' ? BEARER.exec(authorization.trim()) : null;
  if (match) {
    return match[1];
  }
  const body = source.body;
  if (typeof body === 'object' && body !== null && 'token' in body) {
    const token = (body as { token: unknown }).token;
    return typeof token === 'string' && token.length > 0 ? token : undefined;
  }
  return undefined;
}

/** Quita `token` del cuerpo para que los DTO con `forbidNonWhitelisted` no lo rechacen. */
export function stripBodyToken(body: unknown): void {
  if (typeof body === 'object' && body !== null && 'token' in body) {
    delete (body as { token?: unknown }).token;
  }
}

/**
 * Compara en tiempo constante. Se comparan los hashes para que la longitud
 * del valor recibido no cambie el tiempo de la comparación.
 */
export function secretsMatch(provided: string, expected: string): boolean {
  const digest = (value: string): Buffer => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(provided), digest(expected));
}
