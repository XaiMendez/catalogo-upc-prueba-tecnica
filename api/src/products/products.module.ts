import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subcategory } from '../catalog/subcategory.entity';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { Product } from './product.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Product, Subcategory])],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
