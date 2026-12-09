import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableCors({
    origin: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Jwt-Secret'],
  });
  const port = app.get(ConfigService).getOrThrow<number>('API_PORT');
  await app.listen(port);
  new Logger('Bootstrap').log(`API escuchando en el puerto ${port}`);
}

void bootstrap();
