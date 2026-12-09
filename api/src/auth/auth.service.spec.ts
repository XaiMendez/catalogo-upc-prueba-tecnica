import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';
import { hashPassword } from '../users/password-hasher';
import type { User } from '../users/user.entity';
import { AuthService } from './auth.service';
import { verifyToken } from './jwt';

const SECRET = 'secreto-de-prueba-1234567890';

function buildService(user: User | null, env: Record<string, number | string> = {}): AuthService {
  const users = { findOne: jest.fn().mockResolvedValue(user) } as unknown as Repository<User>;
  const config = {
    get: (key: string, fallback?: unknown) => env[key] ?? fallback,
    getOrThrow: () => SECRET,
  } as unknown as ConfigService;
  return new AuthService(users, config);
}

describe('AuthService.login', () => {
  let admin: User;

  beforeAll(async () => {
    admin = {
      id: 7,
      username: 'admin@prueba.local',
      role: 'admin',
      passwordHash: await hashPassword('Admin123!'),
    };
  });

  it('devuelve un token válido con el usuario y su rol', async () => {
    const result = await buildService(admin).login('admin@prueba.local', 'Admin123!');

    expect(result).toMatchObject({
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: { username: 'admin@prueba.local', role: 'admin' },
    });
    expect(verifyToken(result.token, SECRET)).toMatchObject({
      sub: 7,
      username: 'admin@prueba.local',
      role: 'admin',
    });
  });

  it('usa la expiración configurada', async () => {
    const result = await buildService(admin, { JWT_EXPIRES_IN_SECONDS: 900 }).login(
      'admin@prueba.local',
      'Admin123!',
    );
    const { iat, exp } = verifyToken(result.token, SECRET);
    expect(result.expiresIn).toBe(900);
    expect(exp - iat).toBe(900);
  });

  it('rechaza una contraseña incorrecta', async () => {
    await expect(buildService(admin).login('admin@prueba.local', 'mala')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rechaza un usuario inexistente con el mismo mensaje que una contraseña incorrecta', async () => {
    const wrongPassword = await buildService(admin)
      .login('admin@prueba.local', 'mala')
      .catch((error: UnauthorizedException) => error.message);
    const unknownUser = await buildService(null)
      .login('nadie@prueba.local', 'Admin123!')
      .catch((error: UnauthorizedException) => error.message);

    expect(unknownUser).toBe('Invalid credentials');
    expect(unknownUser).toBe(wrongPassword);
  });
});
