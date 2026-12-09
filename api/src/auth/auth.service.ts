import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hashPassword, verifyPassword } from '../users/password-hasher';
import { User, type UserRole } from '../users/user.entity';
import { signToken } from './jwt';

export interface LoginResult {
  token: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: { username: string; role: UserRole };
}

const DEFAULT_EXPIRES_IN_SECONDS = 3600;

@Injectable()
export class AuthService {
  // Se calcula una sola vez; sirve para gastar el mismo tiempo cuando el usuario no existe.
  private readonly decoyHash = hashPassword('contraseña-señuelo');

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  async login(username: string, password: string): Promise<LoginResult> {
    const user = await this.users.findOne({ where: { username } });
    const valid = await verifyPassword(password, user?.passwordHash ?? (await this.decoyHash));
    if (!user || !valid) {
      // Mismo error para usuario inexistente y contraseña incorrecta: no revela cuál falló.
      throw new UnauthorizedException('Invalid credentials');
    }

    const expiresIn = this.config.get<number>('JWT_EXPIRES_IN_SECONDS', DEFAULT_EXPIRES_IN_SECONDS);
    const token = signToken(
      { sub: user.id, username: user.username, role: user.role },
      this.config.getOrThrow<string>('JWT_SECRET'),
      expiresIn,
    );
    return {
      token,
      tokenType: 'Bearer',
      expiresIn,
      user: { username: user.username, role: user.role },
    };
  }
}
