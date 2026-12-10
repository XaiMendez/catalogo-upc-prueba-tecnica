import { createHmac, timingSafeEqual } from 'node:crypto';
import type { UserRole } from '../users/user.entity';

export interface TokenPayload {
  sub: number;
  username: string;
  role: UserRole;
}

export interface VerifiedToken extends TokenPayload {
  iat: number;
  /** Ausente cuando el token no expira (lo que pide la prueba). */
  exp?: number;
}

export type TokenErrorReason = 'malformed' | 'invalid-signature' | 'expired';

export class TokenError extends Error {
  constructor(readonly reason: TokenErrorReason) {
    super(`Invalid token: ${reason}`);
  }
}

const HEADER = { alg: 'HS256', typ: 'JWT' } as const;
const ROLES: readonly string[] = ['admin', 'manager'];

const encode = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');
const sign = (data: string, secret: string): Buffer =>
  createHmac('sha256', secret).update(data).digest();
const nowInSeconds = (): number => Math.floor(Date.now() / 1000);

/**
 * Firma un JWT HS256. Sin `expiresInSeconds` el token no expira. `now` (en segundos)
 * se puede inyectar para probar la expiración.
 */
export function signToken(
  payload: TokenPayload,
  secret: string,
  expiresInSeconds?: number,
  now: number = nowInSeconds(),
): string {
  const exp = expiresInSeconds === undefined ? {} : { exp: now + expiresInSeconds };
  const body = encode({ ...payload, iat: now, ...exp });
  const data = `${encode(HEADER)}.${body}`;
  return `${data}.${sign(data, secret).toString('base64url')}`;
}

function parseJson(part: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(Buffer.from(part, 'base64url').toString('utf-8'));
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }
  } catch {
    // se informa abajo como token malformado
  }
  throw new TokenError('malformed');
}

/** Valida firma, algoritmo y expiración; lanza `TokenError` con el motivo si algo falla. */
export function verifyToken(
  token: string,
  secret: string,
  now: number = nowInSeconds(),
): VerifiedToken {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new TokenError('malformed');
  }
  const [headerPart, bodyPart, signaturePart] = parts;

  // Solo se acepta HS256: rechaza `alg: none` y cualquier otro algoritmo.
  const header = parseJson(headerPart);
  if (header.alg !== HEADER.alg) {
    throw new TokenError('malformed');
  }

  const expected = sign(`${headerPart}.${bodyPart}`, secret);
  const received = Buffer.from(signaturePart, 'base64url');
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    throw new TokenError('invalid-signature');
  }

  const body = parseJson(bodyPart);
  const { sub, username, role, iat, exp } = body;
  if (
    typeof sub !== 'number' ||
    typeof username !== 'string' ||
    typeof role !== 'string' ||
    !ROLES.includes(role) ||
    typeof iat !== 'number' ||
    (exp !== undefined && typeof exp !== 'number')
  ) {
    throw new TokenError('malformed');
  }
  if (exp !== undefined && exp <= now) {
    throw new TokenError('expired');
  }
  return { sub, username, role: role as UserRole, iat, exp };
}
