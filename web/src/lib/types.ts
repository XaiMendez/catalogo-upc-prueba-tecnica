export type Role = 'admin' | 'manager';

export interface SessionUser {
  username: string;
  role: Role;
}

export interface Product {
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

export interface ProductInput {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  addedBy: string;
  updatedDate: string;
  modifiedBy: string;
}

export interface Category {
  code: string;
  name: string | null;
}

export interface Subcategory {
  code: string;
  categoryCode: string;
}
