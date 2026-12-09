import type { DuplicateUpc, RejectedRow } from './types';

export interface LoadSummary {
  totalRows: number;
  categories: { created: number };
  subcategories: { created: number };
  products: { inserted: number; updated: number; unchanged: number };
  users: { created: number };
  rejected: RejectedRow[];
  duplicates: DuplicateUpc[];
  warnings: { sourceId: number | null; message: string }[];
}
