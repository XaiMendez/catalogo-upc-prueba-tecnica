import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { resolveCsvPath } from './csv-path';
import { LoaderService } from './loader.service';

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const summary = await app.get(LoaderService).loadFile(resolveCsvPath(app.get(ConfigService)));
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`La carga falló: ${error instanceof Error ? error.message : error}\n`);
  process.exitCode = 1;
});
