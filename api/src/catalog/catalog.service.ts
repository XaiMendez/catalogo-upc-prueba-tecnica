import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { Subcategory } from './subcategory.entity';

export interface CategoryResponse {
  code: string;
  name: string | null;
}

export interface SubcategoryResponse {
  code: string;
  categoryCode: string;
}

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Subcategory) private readonly subcategories: Repository<Subcategory>,
  ) {}

  async findCategories(): Promise<CategoryResponse[]> {
    const rows = await this.categories.find({ order: { code: 'ASC' } });
    return rows.map(({ code, name }) => ({ code, name }));
  }

  async findSubcategories(categoryCode: string): Promise<SubcategoryResponse[]> {
    if (!(await this.categories.exists({ where: { code: categoryCode } }))) {
      throw new NotFoundException(`Category ${categoryCode} not found`);
    }
    const rows = await this.subcategories.find({
      where: { categoryCode },
      order: { code: 'ASC' },
    });
    return rows.map(({ code, categoryCode: parent }) => ({ code, categoryCode: parent }));
  }
}
