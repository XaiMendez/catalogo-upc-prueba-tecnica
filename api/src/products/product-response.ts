import type { Product } from './product.entity';

export interface ProductResponse {
  id: number;
  sourceId: number | null;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/** El UPC se guarda como número y se expone siempre con 12 dígitos. */
export const formatUpc = (code: string): string => code.padStart(12, '0');

/** ISO 8601 UTC sin milisegundos, como el CSV: 2026-01-15T14:30:00Z. */
export const toIsoSeconds = (date: Date): string => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

export function toProductResponse(product: Product): ProductResponse {
  return {
    id: product.id,
    sourceId: product.sourceId,
    upcCode: formatUpc(String(product.upcCode)),
    upcDescription: product.upcDescription,
    categoryCode: product.categoryCode,
    subCategoryCode: product.subcategoryCode,
    dateAdded: toIsoSeconds(product.dateAdded),
    updatedDate: toIsoSeconds(product.updatedDate),
    addedBy: product.addedBy,
    modifiedBy: product.modifiedBy,
  };
}
