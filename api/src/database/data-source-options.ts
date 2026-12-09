import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { Category } from '../catalog/category.entity';
import { Subcategory } from '../catalog/subcategory.entity';
import { Product } from '../products/product.entity';
import { User } from '../users/user.entity';
import { migrations } from './migrations';

export function buildDataSourceOptions(url: string): PostgresConnectionOptions {
  return {
    type: 'postgres',
    url,
    entities: [Category, Subcategory, Product, User],
    migrations,
    synchronize: false,
    connectTimeoutMS: 5000,
  };
}
