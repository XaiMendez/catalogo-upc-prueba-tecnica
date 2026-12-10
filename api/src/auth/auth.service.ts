import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { verifyPassword } from '../users/password-hasher';
import { User } from '../users/user.entity';
import { signToken } from './jwt';
import { secretsMatch } from './token-extractor';

export interface LoginResult {
  accessToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  /**
   * El token se firma siempre con el JWT_SECRET del servidor. Si el cliente envía
   * `X-Jwt-Secret` debe coincidir, de lo contrario cualquiera podría elegir con qué secreto
   * se firma su token. Los mensajes distinguen usuario inexistente de contraseña incorrecta
   * porque así lo exige el criterio de aceptación HU-03.2.
   */
  async login(username: string, password: string, providedSecret?: string): Promise<LoginResult> {
    const secret = this.config.getOrThrow<string>('JWT_SECRET');
    if (providedSecret !== undefined && !secretsMatch(providedSecret, secret)) {
      throw new UnauthorizedException('Invalid JWT secret');
    }

    const user = await this.users.findOne({ where: { username } });
    if (!user) {
      throw new UnauthorizedException('User does not exist');
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      throw new UnauthorizedException('Incorrect password');
    }

    // Sin JWT_EXPIRES_IN_SECONDS el token no expira, como pide la prueba.
    const expiresIn = this.config.get<number>('JWT_EXPIRES_IN_SECONDS');
    const accessToken = signToken(
      { sub: user.id, username: user.username, role: user.role },
      secret,
      expiresIn,
    );
    return { accessToken };
  }
}
