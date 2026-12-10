import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { Auth } from '../auth/auth.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { VerifiedToken } from '../auth/jwt';
import { ProductInputDto } from './product-input.dto';
import type { ProductResponse } from './product-response';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @Auth()
  list(): Promise<ProductResponse[]> {
    return this.products.findAll();
  }

  @Get(':id')
  @Auth()
  detail(@Param('id', ParseIntPipe) id: number): Promise<ProductResponse> {
    return this.products.findOne(id);
  }

  @Post()
  @Auth('admin')
  create(
    @Body() dto: ProductInputDto,
    @CurrentUser() user: VerifiedToken,
  ): Promise<ProductResponse> {
    return this.products.create(dto, user.username);
  }

  @Put(':id')
  @Auth('admin')
  replace(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ProductInputDto,
    @CurrentUser() user: VerifiedToken,
  ): Promise<ProductResponse> {
    return this.products.update(id, dto, user.username);
  }

  @Patch(':id')
  @Auth('admin')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ProductInputDto,
    @CurrentUser() user: VerifiedToken,
  ): Promise<ProductResponse> {
    return this.products.update(id, dto, user.username);
  }

  /** Ruta que pide la prueba: el Front la usa desde un enlace de la tabla. */
  @Get(':id/delete')
  @Auth('admin')
  deleteFromLink(@Param('id', ParseIntPipe) id: number): Promise<{ id: number; deleted: true }> {
    return this.products.remove(id);
  }

  @Delete(':id')
  @Auth('admin')
  remove(@Param('id', ParseIntPipe) id: number): Promise<{ id: number; deleted: true }> {
    return this.products.remove(id);
  }
}
