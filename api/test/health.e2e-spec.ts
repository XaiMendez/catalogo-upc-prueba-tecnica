import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../src/database/data-source-options';
import { HealthModule } from '../src/health/health.module';
import { createTestDatabase, type TestDatabase } from './support/test-database';

describe('GET /health (PostgreSQL real)', () => {
  let testDatabase: TestDatabase;
  let app: INestApplication;

  beforeAll(async () => {
    testDatabase = await createTestDatabase('productos_upc_test_health');
    const moduleRef = await Test.createTestingModule({
      imports: [TypeOrmModule.forRoot(buildDataSourceOptions(testDatabase.url)), HealthModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await testDatabase.drop();
  });

  it('responde 200 sin token cuando la base está disponible', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);

    expect(response.body).toMatchObject({ status: 'ok', database: { status: 'up' } });
    expect(typeof response.body.uptimeSeconds).toBe('number');
  });

  it('responde 503 cuando se pierde la conexión con la base', async () => {
    await app.get(DataSource).destroy();

    const response = await request(app.getHttpServer()).get('/health').expect(503);

    expect(response.body).toMatchObject({ status: 'error', database: { status: 'down' } });
  });
});
