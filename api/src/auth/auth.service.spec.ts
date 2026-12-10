import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';
import { hashPassword } from '../users/password-hasher';
import type { User } from '../users/user.entity';
import { AuthService } from './auth.service';
import { verifyToken } from './jwt';

const SECRET = 'secreto-de-prueba-1234567890';

function buildService(user: User | null, env: Record<string, number> = {}): AuthService {
  const users = { findOne: jest.fn().mockResolvedValue(user) } as unknown as Repository<User>;
  const config = {
    get: (key: string) => env[key],
    getOrThrow: () => SECRET,
  } as unknown as ConfigService;
  return new AuthService(users, config);
}

async function messageOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof UnauthorizedException) {
      return error.message;
    }
    throw error;
  }
  throw new Error('Se esperaba un 401');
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

  it('devuelve solo { accessToken } con un token válido que incluye el rol', async () => {
    const result = await buildService(admin).login('admin@prueba.local', 'Admin123!');

    expect(Object.keys(result)).toEqual(['accessToken']);
    expect(verifyToken(result.accessToken, SECRET)).toMatchObject({
      sub: 7,
      username: 'admin@prueba.local',
      role: 'admin',
    });
  });

  it('emite un token sin expiración por defecto', async () => {
    const { accessToken } = await buildService(admin).login('admin@prueba.local', 'Admin123!');
    expect(verifyToken(accessToken, SECRET).exp).toBeUndefined();
  });

  it('expira si se configura JWT_EXPIRES_IN_SECONDS', async () => {
    const { accessToken } = await buildService(admin, { JWT_EXPIRES_IN_SECONDS: 900 }).login(
      'admin@prueba.local',
      'Admin123!',
    );
    const { iat, exp } = verifyToken(accessToken, SECRET);
    expect((exp ?? 0) - iat).toBe(900);
  });

  it('acepta X-Jwt-Secret cuando coincide con el del servidor', async () => {
    await expect(
      buildService(admin).login('admin@prueba.local', 'Admin123!', SECRET),
    ).resolves.toHaveProperty('accessToken');
  });

  it('rechaza un X-Jwt-Secret distinto: el cliente no elige con qué secreto se firma', async () => {
    const message = await messageOf(
      buildService(admin).login('admin@prueba.local', 'Admin123!', 'secreto-del-cliente-123'),
    );
    expect(message).toBe('Invalid JWT secret');
  });

  it('indica que el usuario no existe', async () => {
    const message = await messageOf(buildService(null).login('nadie@prueba.local', 'x'));
    expect(message).toBe('User does not exist');
  });

  it('indica que la contraseña es incorrecta', async () => {
    const message = await messageOf(buildService(admin).login('admin@prueba.local', 'mala'));
    expect(message).toBe('Incorrect password');
  });
});
