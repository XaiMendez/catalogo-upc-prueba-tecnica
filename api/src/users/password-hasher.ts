import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriveKey: (password: string, salt: Buffer, length: number) => Promise<Buffer> =
  promisify(scrypt);

const SALT_LENGTH = 16;
const KEY_LENGTH = 32;
const SCHEME = 'scrypt';

/** Formato: scrypt:<sal en base64>:<clave en base64> (cabe en varchar(100)). */
export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await deriveKey(plain, salt, KEY_LENGTH);
  return `${SCHEME}:${salt.toString('base64')}:${key.toString('base64')}`;
}

export async function verifyPassword(plain: string, stored: string): Promise<boolean> {
  const [scheme, saltBase64, keyBase64] = stored.split(':');
  if (scheme !== SCHEME || !saltBase64 || !keyBase64) {
    return false;
  }
  const expected = Buffer.from(keyBase64, 'base64');
  const actual = await deriveKey(plain, Buffer.from(saltBase64, 'base64'), expected.length);
  return timingSafeEqual(actual, expected);
}
