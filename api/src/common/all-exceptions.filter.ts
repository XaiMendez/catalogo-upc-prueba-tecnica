import { STATUS_CODES } from 'node:http';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

export function describeError(error: unknown): string {
  if (error instanceof QueryFailedError) {
    const detail = (error.driverError as { detail?: string } | undefined)?.detail;
    return detail ? `${error.message} (${detail})` : error.message;
  }
  if (error instanceof Error) {
    return `${error.name}: ${error.message}`;
  }
  return typeof error === 'string' ? error : JSON.stringify(error);
}

/**
 * Formato único de error: statusCode, message, error, path, timestamp. En errores inesperados,
 * y solo con EXPOSE_ERROR_DETAILS=true, añade `detail` con el mensaje técnico (HU-02.10).
 * `path` no incluye la query string porque en el login lleva la contraseña.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly config: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let detail: string | undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === 'string'
          ? body
          : ((body as { message?: string | string[] }).message ?? exception.message);
    } else {
      detail = describeError(exception);
      this.logger.error(detail, exception instanceof Error ? exception.stack : undefined);
    }

    const expose = this.config.get<string>('EXPOSE_ERROR_DETAILS') === 'true';
    response.status(statusCode).json({
      statusCode,
      message,
      error: STATUS_CODES[statusCode] ?? 'Error',
      path: request.path,
      timestamp: new Date().toISOString(),
      ...(expose && detail ? { detail } : {}),
    });
  }
}
