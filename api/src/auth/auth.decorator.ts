import { applyDecorators, UseGuards } from '@nestjs/common';
import type { UserRole } from '../users/user.entity';
import { AuthGuard } from './auth.guard';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';

/** Protege una ruta o controlador: `@Auth()` exige sesión y `@Auth('admin')` además el rol. */
export const Auth = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  applyDecorators(UseGuards(AuthGuard, RolesGuard), Roles(...roles));
