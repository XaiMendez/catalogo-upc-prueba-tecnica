import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';
import { AuthModule } from '../../src/auth/auth.module';
import { CatalogModule } from '../../src/catalog/catalog.module';
import { AllExceptionsFilter } from '../../src/common/all-exceptions.filter';
import { buildDataSourceOptions } from '../../src/database/data-source-options';
import { LoaderService } from '../../src/loader/loader.service';
import { ProductsModule } from '../../src/products/products.module';
import { createTestDatabase, type TestDatabase } from './test-database';

export const SECRET = 'secreto-de-prueba-1234567890';
export const ISO_SECONDS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
export const bearer = (token: string): [string, string] => ['Authorization', `Bearer ${token}`];

const CSV = readFileSync(join(__dirname, '..', '..', '..', 'data', 'productos.csv'), 'utf-8');

export interface ProductsApp {
  http: () => ReturnType<INestApplication['getHttpServer']>;
  admin: string;
  manager: string;
  close: () => Promise<void>;
}

/** Levanta la API (auth, catálogo y productos) sobre una base nueva con el CSV ya cargado. */
export async function createProductsApp(databaseName: string): Promise<ProductsApp> {
  const testDatabase: TestDatabase = await createTestDatabase(databaseName);
  await new LoaderService(testDatabase.dataSource).load(CSV);

  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        load: [() => ({ JWT_SECRET: SECRET, EXPOSE_ERROR_DETAILS: 'true' })],
      }),
      TypeOrmModule.forRoot(buildDataSourceOptions(testDatabase.url)),
      AuthModule,
      CatalogModule,
      ProductsModule,
    ],
    providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
  }).compile();
  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  await app.init();

  const http = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();
  const login = async (username: string, password: string): Promise<string> => {
    const response = await request(http())
      .get('/auth/login')
      .query({ username, password })
      .set('X-Jwt-Secret', SECRET)
      .expect(200);
    return response.body.accessToken;
  };

  return {
    http,
    admin: await login('admin@prueba.local', 'Admin123!'),
    manager: await login('manager@prueba.local', 'Manager123!'),
    close: async () => {
      await app.close();
      await testDatabase.drop();
    },
  };
}
