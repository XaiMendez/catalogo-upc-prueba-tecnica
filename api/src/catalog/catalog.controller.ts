import { Controller, Get, Param } from '@nestjs/common';
import { Auth } from '../auth/auth.decorator';
import { CatalogService, type CategoryResponse, type SubcategoryResponse } from './catalog.service';

@Controller('categories')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @Auth()
  list(): Promise<CategoryResponse[]> {
    return this.catalog.findCategories();
  }

  @Get(':categoryCode/subcategories')
  @Auth()
  subcategories(@Param('categoryCode') categoryCode: string): Promise<SubcategoryResponse[]> {
    return this.catalog.findSubcategories(categoryCode);
  }
}
