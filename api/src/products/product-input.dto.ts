import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsISO8601, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const numberToString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'number' ? String(value) : value;

const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

/** Fecha y hora ISO 8601 completas (2026-01-15T14:30:00Z) y existentes en el calendario. */
const IsDateTime = (): PropertyDecorator =>
  applyDecorators(
    Matches(DATE_TIME, { message: 'must be an ISO 8601 date-time such as 2026-01-15T14:30:00Z' }),
    IsISO8601({ strict: true, strictSeparator: true }),
  );

/** Cuerpo de POST y PUT/PATCH. El `token` lo consume y retira `AuthGuard` antes de validar. */
export class ProductInputDto {
  @Transform(numberToString)
  @Matches(/^\d{12}$/, { message: 'upcCode is required and must be a 12-digit numeric string' })
  upcCode!: string;

  @IsString()
  @IsNotEmpty({ message: 'categoryCode is required' })
  @MaxLength(10)
  categoryCode!: string;

  @IsString()
  @IsNotEmpty({ message: 'subCategoryCode is required' })
  @MaxLength(20)
  subCategoryCode!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  upcDescription?: string | null;

  @IsOptional()
  @IsDateTime()
  dateAdded?: string;

  @IsOptional()
  @IsDateTime()
  updatedDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  addedBy?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  modifiedBy?: string;
}
