import { Controller, Get, Headers, Query } from '@nestjs/common';
import { AuthService, type LoginResult } from './auth.service';
import { LoginDto } from './login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** GET con credenciales en la URL: lo impone el enunciado y se documenta como riesgo aceptado. */
  @Get('login')
  login(
    @Query() query: LoginDto,
    @Headers('x-jwt-secret') jwtSecret?: string,
  ): Promise<LoginResult> {
    return this.auth.login(query.username, query.password, jwtSecret);
  }
}
