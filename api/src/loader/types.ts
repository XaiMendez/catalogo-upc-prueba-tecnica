export interface LoadedRow {
  sourceId: number | null;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subcategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
  warnings: string[];
}

export interface RejectedRow {
  sourceId: string;
  reason: string;
}

export type RowResult =
  { kind: 'ok'; row: LoadedRow } | { kind: 'rejected'; rejection: RejectedRow };

export interface DuplicateUpc {
  upcCode: string;
  keptSourceId: number | null;
  discardedSourceId: number | null;
}

export interface LoadPlan {
  totalRows: number;
  products: LoadedRow[];
  rejected: RejectedRow[];
  duplicates: DuplicateUpc[];
}
