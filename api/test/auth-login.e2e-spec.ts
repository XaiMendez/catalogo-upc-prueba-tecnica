import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';
import { AuthModule } from '../src/auth/auth.module';
import { verifyToken } from '../src/auth/jwt';
import { buildDataSourceOptions } from '../src/database/data-source-options';
import { SEED_USERS } from '../src/users/seed-users';
import { hashPassword } from '../src/users/password-hasher';
import { createTestDatabase, type TestDatabase } from './support/test-database';

const SECRET = 'secreto-de-prueba-1234567890';

describe('GET /auth/login (PostgreSQL real)', () => {
  let testDatabase: TestDatabase;
  let app: INestApplication;

  beforeAll(async () => {
    testDatabase = await createTestDatabase('productos_upc_test_auth');
    for (const { username, password, role } of SEED_USERS) {
      await testDatabase.dataSource.query(
        `INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)`,
        [username, await hashPassword(password), role],
      );
    }

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET: SECRET })],
        }),
        TypeOrmModule.forRoot(buildDataSourceOptions(testDatabase.url)),
        AuthModule,
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await testDatabase.drop();
  });

  const login = (username: unknown, password: unknown, secret: string | undefined = SECRET) => {
    const req = request(app.getHttpServer()).get('/auth/login').query({ username, password });
    return secret === undefined ? req : req.set('X-Jwt-Secret', secret);
  };

  it('devuelve 200 con { accessToken } y el rol dentro del token', async () => {
    const response = await login('manager@prueba.local', 'Manager123!').expect(200);

    expect(Object.keys(response.body)).toEqual(['accessToken']);
    expect(verifyToken(response.body.accessToken, SECRET)).toMatchObject({ role: 'manager' });
    expect(JSON.stringify(response.body)).not.toContain('Manager123');
  });

  it('el token no expira', async () => {
    const response = await login('admin@prueba.local', 'Admin123!').expect(200);
    expect(verifyToken(response.body.accessToken, SECRET).exp).toBeUndefined();
  });

  it('funciona sin X-Jwt-Secret usando el secreto del servidor', async () => {
    await login('admin@prueba.local', 'Admin123!', undefined).expect(200);
  });

  it('devuelve 401 indicando que la contraseña es incorrecta', async () => {
    const response = await login('admin@prueba.local', 'incorrecta').expect(401);
    expect(response.body.message).toBe('Incorrect password');
  });

  it('devuelve 401 indicando que el usuario no existe', async () => {
    const response = await login('nadie@prueba.local', 'Admin123!').expect(401);
    expect(response.body.message).toBe('User does not exist');
  });

  it('devuelve 401 con un X-Jwt-Secret distinto al del servidor', async () => {
    await login('admin@prueba.local', 'Admin123!', 'otro-secreto-distinto').expect(401);
  });

  it.each([
    ['sin parámetros', undefined, undefined],
    ['con campos vacíos', '', ''],
    ['con tipos incorrectos', ['a', 'b'], { $ne: 1 }],
  ])('devuelve 400 %s', async (_name, username, password) => {
    await login(username, password).expect(400);
  });
});
