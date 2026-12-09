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

describe('POST /auth/login (PostgreSQL real)', () => {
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
          load: [() => ({ JWT_SECRET: SECRET, JWT_EXPIRES_IN_SECONDS: 900 })],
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

  it('devuelve 200 y un token válido con el rol del usuario', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'manager@prueba.local', password: 'Manager123!' })
      .expect(200);

    expect(response.body).toMatchObject({
      tokenType: 'Bearer',
      expiresIn: 900,
      user: { username: 'manager@prueba.local', role: 'manager' },
    });
    expect(verifyToken(response.body.token, SECRET)).toMatchObject({ role: 'manager' });
    expect(JSON.stringify(response.body)).not.toContain('password');
  });

  it('devuelve 401 con una contraseña incorrecta', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'admin@prueba.local', password: 'incorrecta' })
      .expect(401);
  });

  it('devuelve 401 con un usuario inexistente', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'nadie@prueba.local', password: 'Admin123!' })
      .expect(401);
  });

  it.each([
    ['sin cuerpo', {}],
    ['con campos vacíos', { username: '', password: '' }],
    ['con campos de más', { username: 'a', password: 'b', role: 'admin' }],
    ['con tipos incorrectos', { username: 1, password: { $ne: null } }],
  ])('devuelve 400 %s', async (_name, body) => {
    await request(app.getHttpServer()).post('/auth/login').send(body).expect(400);
  });
});
