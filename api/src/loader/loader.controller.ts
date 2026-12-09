import { Controller, HttpCode, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { resolveCsvPath } from './csv-path';
import type { LoadSummary } from './load-summary';
import { LoaderService } from './loader.service';

@Controller('load')
export class LoaderController {
  constructor(
    private readonly loader: LoaderService,
    private readonly config: ConfigService,
  ) {}

  /** Público por diseño (la prueba lo pide para facilitar la instalación); es idempotente. */
  @Post()
  @HttpCode(200)
  run(): Promise<LoadSummary> {
    return this.loader.loadFile(resolveCsvPath(this.config));
  }
}
