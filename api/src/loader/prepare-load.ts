import { parseCsv } from './csv-parser';
import { normalizeRow } from './row-normalizer';
import type { DuplicateUpc, LoadedRow, LoadPlan, RejectedRow } from './types';

/** Si un UPC se repite gana el UpdatedDate más reciente; en un empate, el primero. */
function dedupeByUpc(rows: LoadedRow[]): { products: LoadedRow[]; duplicates: DuplicateUpc[] } {
  const byUpc = new Map<string, LoadedRow>();
  const duplicates: DuplicateUpc[] = [];
  for (const row of rows) {
    const existing = byUpc.get(row.upcCode);
    if (!existing) {
      byUpc.set(row.upcCode, row);
      continue;
    }
    const replaces = row.updatedDate.getTime() > existing.updatedDate.getTime();
    const [kept, discarded] = replaces ? [row, existing] : [existing, row];
    byUpc.set(row.upcCode, kept);
    duplicates.push({
      upcCode: row.upcCode,
      keptSourceId: kept.sourceId,
      discardedSourceId: discarded.sourceId,
    });
  }
  return { products: [...byUpc.values()], duplicates };
}

/** Calcula qué se cargaría del CSV, sin tocar la base de datos. */
export function prepareLoad(csvText: string): LoadPlan {
  const [, ...dataRows] = parseCsv(csvText);
  const accepted: LoadedRow[] = [];
  const rejected: RejectedRow[] = [];
  for (const fields of dataRows) {
    const result = normalizeRow(fields);
    if (result.kind === 'ok') {
      accepted.push(result.row);
    } else {
      rejected.push(result.rejection);
    }
  }
  const { products, duplicates } = dedupeByUpc(accepted);
  return { totalRows: dataRows.length, products, rejected, duplicates };
}
