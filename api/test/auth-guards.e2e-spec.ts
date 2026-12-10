import {
  Body,
  Controller,
  Get,
  type INestApplication,
  Post,
  Req,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { IsString } from 'class-validator';
import request from 'supertest';
import { Auth } from '../src/auth/auth.decorator';
import type { AuthenticatedRequest } from '../src/auth/authenticated-request';
import { signToken } from '../src/auth/jwt';

const SECRET = 'secreto-de-prueba-1234567890';
const admin = signToken({ sub: 1, username: 'admin@prueba.local', role: 'admin' }, SECRET, 600);
const manager = signToken(
  { sub: 2, username: 'manager@prueba.local', role: 'manager' },
  SECRET,
  600,
);
const expired = signToken(
  { sub: 1, username: 'admin@prueba.local', role: 'admin' },
  SECRET,
  60,
  Math.floor(Date.now() / 1000) - 600,
);

class EchoDto {
  @IsString()
  name!: string;
}

@Controller('probe')
class ProbeController {
  @Get('any')
  @Auth()
  any(@Req() req: AuthenticatedRequest): { username?: string } {
    return { username: req.user?.username };
  }

  @Get('admin')
  @Auth('admin')
  adminOnly(): { ok: true } {
    return { ok: true };
  }

  @Post('echo')
  @Auth()
  echo(@Body() dto: EchoDto): EchoDto {
    return dto;
  }
}

describe('guards de autenticación y roles', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET: SECRET })],
        }),
      ],
      controllers: [ProbeController],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const server = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();

  it('401 sin token', async () => {
    await request(server()).get('/probe/any').expect(401);
  });

  it('401 con token vencido o con basura', async () => {
    await request(server()).get('/probe/any').set('Authorization', `Bearer ${expired}`).expect(401);
    await request(server()).get('/probe/any').set('Authorization', 'Bearer basura').expect(401);
  });

  it('200 con Bearer válido y expone el usuario', async () => {
    const response = await request(server())
      .get('/probe/any')
      .set('Authorization', `Bearer ${manager}`)
      .expect(200);
    expect(response.body).toEqual({ username: 'manager@prueba.local' });
  });

  it('acepta X-Jwt-Secret correcto y rechaza uno incorrecto con 401', async () => {
    await request(server())
      .get('/probe/any')
      .set('Authorization', `Bearer ${admin}`)
      .set('X-Jwt-Secret', SECRET)
      .expect(200);
    await request(server())
      .get('/probe/any')
      .set('Authorization', `Bearer ${admin}`)
      .set('X-Jwt-Secret', 'incorrecto')
      .expect(401);
  });

  it('403 cuando un manager entra a una ruta de admin, 200 para el admin', async () => {
    await request(server())
      .get('/probe/admin')
      .set('Authorization', `Bearer ${manager}`)
      .expect(403);
    await request(server()).get('/probe/admin').set('Authorization', `Bearer ${admin}`).expect(200);
  });

  it('acepta el token en body.token sin romper la validación del DTO', async () => {
    const response = await request(server())
      .post('/probe/echo')
      .send({ name: 'Leche', token: admin })
      .expect(201);
    expect(response.body).toEqual({ name: 'Leche' });
  });

  it('ignora los campos desconocidos sin fallar y sin dejarlos pasar', async () => {
    const response = await request(server())
      .post('/probe/echo')
      .set('Authorization', `Bearer ${admin}`)
      .send({ name: 'Leche', extra: true, id: 99 })
      .expect(201);
    expect(response.body).toEqual({ name: 'Leche' });
  });
});
