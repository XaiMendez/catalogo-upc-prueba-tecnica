import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export class EnvironmentVariables {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  API_PORT!: number;

  @IsString()
  @MinLength(1)
  DATABASE_URL!: string;

  @IsString()
  @MinLength(16)
  JWT_SECRET!: string;

  @IsOptional()
  @IsInt()
  @Min(60)
  JWT_EXPIRES_IN_SECONDS?: number;

  @IsIn(['true', 'false'])
  EXPOSE_ERROR_DETAILS!: string;

  @IsOptional()
  @IsString()
  CSV_PATH?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  RUN_MIGRATIONS?: string;
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const parsed = plainToInstance(EnvironmentVariables, config, { enableImplicitConversion: true });
  const errors = validateSync(parsed, { skipMissingProperties: false });
  if (errors.length > 0) {
    const fields = errors.map((error) => error.property).join(', ');
    throw new Error(`Variables de entorno inválidas: ${fields}`);
  }
  return parsed;
}
