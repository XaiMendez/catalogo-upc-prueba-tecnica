import { createHmac } from 'node:crypto';
import { signToken, TokenError, verifyToken, type TokenPayload } from './jwt';

const SECRET = 'secreto-de-prueba-1234567890';
const NOW = 1_800_000_000;
const PAYLOAD: TokenPayload = { sub: 7, username: 'admin@prueba.local', role: 'admin' };

const b64 = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');

function reasonOf(action: () => unknown): string | undefined {
  try {
    action();
  } catch (error) {
    return error instanceof TokenError ? error.reason : 'other';
  }
  return undefined;
}

describe('jwt', () => {
  it('firma y verifica un token devolviendo el payload con iat y exp', () => {
    const token = signToken(PAYLOAD, SECRET, 3600, NOW);
    expect(verifyToken(token, SECRET, NOW + 10)).toEqual({
      ...PAYLOAD,
      iat: NOW,
      exp: NOW + 3600,
    });
  });

  it('emite un token que no expira cuando no se indica duración', () => {
    const token = signToken(PAYLOAD, SECRET, undefined, NOW);
    const verified = verifyToken(token, SECRET, NOW + 10 * 365 * 24 * 3600);
    expect(verified).toEqual({ ...PAYLOAD, iat: NOW });
    expect(verified.exp).toBeUndefined();
  });

  it('tiene tres partes y no incluye datos sensibles en claro', () => {
    const token = signToken(PAYLOAD, SECRET, 3600, NOW);
    expect(token.split('.')).toHaveLength(3);
    expect(token).not.toContain(SECRET);
  });

  it('rechaza un token vencido', () => {
    const token = signToken(PAYLOAD, SECRET, 60, NOW);
    expect(reasonOf(() => verifyToken(token, SECRET, NOW + 60))).toBe('expired');
    expect(reasonOf(() => verifyToken(token, SECRET, NOW + 59))).toBeUndefined();
  });

  it('rechaza un token firmado con otro secreto', () => {
    const token = signToken(PAYLOAD, 'otro-secreto-distinto-123456', 3600, NOW);
    expect(reasonOf(() => verifyToken(token, SECRET, NOW))).toBe('invalid-signature');
  });

  it('rechaza un token con el payload manipulado (escalada de rol)', () => {
    const [header, , signature] = signToken(
      { ...PAYLOAD, role: 'manager' },
      SECRET,
      3600,
      NOW,
    ).split('.');
    const forgedBody = b64({ ...PAYLOAD, role: 'admin', iat: NOW, exp: NOW + 3600 });
    expect(reasonOf(() => verifyToken(`${header}.${forgedBody}.${signature}`, SECRET, NOW))).toBe(
      'invalid-signature',
    );
  });

  it('rechaza alg "none" aunque la firma venga vacía', () => {
    const body = b64({ ...PAYLOAD, iat: NOW, exp: NOW + 3600 });
    const token = `${b64({ alg: 'none', typ: 'JWT' })}.${body}.`;
    expect(reasonOf(() => verifyToken(token, SECRET, NOW))).toBe('malformed');
  });

  it('rechaza otro algoritmo aunque la firma sea válida para ese encabezado', () => {
    const data = `${b64({ alg: 'HS512', typ: 'JWT' })}.${b64({ ...PAYLOAD, iat: NOW, exp: NOW + 60 })}`;
    const signature = createHmac('sha256', SECRET).update(data).digest('base64url');
    expect(reasonOf(() => verifyToken(`${data}.${signature}`, SECRET, NOW))).toBe('malformed');
  });

  it.each(['', 'abc', 'a.b', 'a.b.c.d', '..'])('rechaza el valor malformado "%s"', (value) => {
    expect(reasonOf(() => verifyToken(value, SECRET, NOW))).toBe('malformed');
  });

  it('rechaza un token bien firmado pero con rol desconocido', () => {
    const data = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ ...PAYLOAD, role: 'root', iat: NOW, exp: NOW + 60 })}`;
    const signature = createHmac('sha256', SECRET).update(data).digest('base64url');
    expect(reasonOf(() => verifyToken(`${data}.${signature}`, SECRET, NOW))).toBe('malformed');
  });
});
