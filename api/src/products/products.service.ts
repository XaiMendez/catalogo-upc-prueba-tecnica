import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Subcategory } from '../catalog/subcategory.entity';
import type { ProductInputDto } from './product-input.dto';
import { formatUpc, type ProductResponse, toProductResponse } from './product-response';
import { Product } from './product.entity';

const INT_MAX = 2_147_483_647;
const UNIQUE_VIOLATION = '23505';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Subcategory) private readonly subcategories: Repository<Subcategory>,
  ) {}

  async findAll(): Promise<ProductResponse[]> {
    const rows = await this.products.find({ order: { id: 'ASC' } });
    return rows.map(toProductResponse);
  }

  async findOne(id: number): Promise<ProductResponse> {
    return toProductResponse(await this.getOrFail(id));
  }

  async create(dto: ProductInputDto, username: string): Promise<ProductResponse> {
    await this.assertClassification(dto.categoryCode, dto.subCategoryCode);
    await this.assertUpcAvailable(dto.upcCode);

    const now = new Date();
    const product = this.products.create({
      sourceId: null,
      upcCode: dto.upcCode,
      upcDescription: dto.upcDescription ?? null,
      categoryCode: dto.categoryCode,
      subcategoryCode: dto.subCategoryCode,
      dateAdded: dto.dateAdded ? new Date(dto.dateAdded) : now,
      updatedDate: dto.updatedDate ? new Date(dto.updatedDate) : now,
      addedBy: dto.addedBy ?? username,
      modifiedBy: dto.modifiedBy ?? username,
    });
    return toProductResponse(await this.save(product));
  }

  async update(id: number, dto: ProductInputDto, username: string): Promise<ProductResponse> {
    const product = await this.getOrFail(id);
    await this.assertClassification(dto.categoryCode, dto.subCategoryCode);
    if (formatUpc(dto.upcCode) !== formatUpc(String(product.upcCode))) {
      await this.assertUpcAvailable(dto.upcCode);
    }

    product.upcCode = dto.upcCode;
    product.categoryCode = dto.categoryCode;
    product.subcategoryCode = dto.subCategoryCode;
    if (dto.upcDescription !== undefined) {
      product.upcDescription = dto.upcDescription;
    }
    if (dto.dateAdded) {
      product.dateAdded = new Date(dto.dateAdded);
    }
    if (dto.addedBy) {
      product.addedBy = dto.addedBy;
    }
    product.updatedDate = dto.updatedDate ? new Date(dto.updatedDate) : new Date();
    product.modifiedBy = dto.modifiedBy ?? username;
    return toProductResponse(await this.save(product));
  }

  async remove(id: number): Promise<{ id: number; deleted: true }> {
    const product = await this.getOrFail(id);
    await this.products.remove(product);
    return { id, deleted: true };
  }

  private async getOrFail(id: number): Promise<Product> {
    const product =
      id >= 1 && id <= INT_MAX ? await this.products.findOne({ where: { id } }) : null;
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return product;
  }

  /** La SubCategoría debe existir y pertenecer a la Categoría indicada. */
  private async assertClassification(categoryCode: string, subCategoryCode: string): Promise<void> {
    const subcategory = await this.subcategories.findOne({ where: { code: subCategoryCode } });
    if (!subcategory) {
      throw new BadRequestException(`subCategoryCode ${subCategoryCode} does not exist`);
    }
    if (subcategory.categoryCode !== categoryCode) {
      throw new BadRequestException(
        `subCategoryCode ${subCategoryCode} does not belong to category ${categoryCode}`,
      );
    }
  }

  private async assertUpcAvailable(upcCode: string): Promise<void> {
    if (await this.products.findOne({ where: { upcCode } })) {
      throw new ConflictException(`UPC code ${formatUpc(upcCode)} already exists`);
    }
  }

  /** Cubre la carrera entre dos altas simultáneas: la restricción UNIQUE manda. */
  private async save(product: Product): Promise<Product> {
    try {
      return await this.products.save(product);
    } catch (error) {
      const code = (error as { driverError?: { code?: string } }).driverError?.code;
      if (error instanceof QueryFailedError && code === UNIQUE_VIOLATION) {
        throw new ConflictException(
          `UPC code ${formatUpc(String(product.upcCode))} already exists`,
        );
      }
      throw error;
    }
  }
}
