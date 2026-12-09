import { parseDate } from './date-parser';
import type { RowResult } from './types';

const EXPECTED_COLUMNS = 9;
const UPC_LENGTH = 12;

/**
 * Una descripción con una coma sin comillas desplaza las columnas (10 campos en vez de 9).
 * Se repara solo cuando el desplazamiento es inequívoco: el tercer campo no es numérico
 * y el cuarto es un UPC de 12 dígitos.
 */
export function repairShiftedRow(fields: string[]): string[] {
  const shifted =
    fields.length === EXPECTED_COLUMNS + 1 &&
    !/^\d+$/.test(fields[2].trim()) &&
    new RegExp(`^\\d{${UPC_LENGTH}}$`).test(fields[3].trim());
  if (!shifted) {
    return fields;
  }
  return [fields[0], `${fields[1]},${fields[2]}`, ...fields.slice(3)];
}

function normalizeUpc(raw: string, warnings: string[]): string | null {
  if (new RegExp(`^\\d{${UPC_LENGTH}}$`).test(raw)) {
    return raw;
  }
  if (new RegExp(`^\\d{1,${UPC_LENGTH - 1}}$`).test(raw)) {
    warnings.push(`UPC padded to ${UPC_LENGTH} digits: ${raw}`);
    return raw.padStart(UPC_LENGTH, '0');
  }
  return null;
}

function resolveDates(
  addedRaw: string,
  updatedRaw: string,
  warnings: string[],
): { added: Date; updated: Date } | null {
  const added = parseDate(addedRaw);
  const updated = parseDate(updatedRaw);
  const fallback = added ?? updated;
  if (!fallback) {
    return null;
  }
  if (!added) {
    warnings.push(`Invalid DateAdded "${addedRaw}" replaced by UpdatedDate`);
  }
  if (!updated) {
    warnings.push(`Invalid UpdatedDate "${updatedRaw}" replaced by DateAdded`);
  }
  if (added?.nonIso || updated?.nonIso) {
    warnings.push('Non-ISO date interpreted as UTC');
  }
  const addedDate = (added ?? fallback).date;
  const updatedDate = (updated ?? fallback).date;
  if (updatedDate < addedDate) {
    warnings.push('UpdatedDate is earlier than DateAdded');
  }
  return { added: addedDate, updated: updatedDate };
}

function reject(sourceId: string, reason: string): RowResult {
  return { kind: 'rejected', rejection: { sourceId, reason } };
}

export function normalizeRow(rawFields: string[]): RowResult {
  const repaired = repairShiftedRow(rawFields);
  const fields = repaired.map((field) => field.trim());
  const warnings: string[] = [];
  if (repaired.length !== rawFields.length) {
    warnings.push('Shifted row repaired');
  }
  const sourceId = fields[0] ?? '';
  if (fields.length !== EXPECTED_COLUMNS) {
    return reject(sourceId, `Expected ${EXPECTED_COLUMNS} columns but found ${fields.length}`);
  }

  const [, description, upcRaw, categoryRaw, subcategoryRaw, addedRaw, updatedRaw] = fields;
  const [addedBy, modifiedBy] = [fields[7], fields[8]];

  const upcCode = normalizeUpc(upcRaw, warnings);
  if (!upcCode) {
    return reject(sourceId, `Invalid UPC: "${upcRaw}"`);
  }
  const categoryCode = categoryRaw.toUpperCase();
  const subcategoryCode = subcategoryRaw.toUpperCase();
  if (!categoryCode) {
    return reject(sourceId, 'Missing category code');
  }
  if (!subcategoryCode) {
    return reject(sourceId, 'Missing subcategory code');
  }
  if (!subcategoryCode.startsWith(`${categoryCode}-`)) {
    return reject(
      sourceId,
      `Subcategory ${subcategoryCode} does not belong to category ${categoryCode}`,
    );
  }
  if (!addedBy || !modifiedBy) {
    return reject(sourceId, 'Missing AddedBy or ModifiedBy');
  }
  const dates = resolveDates(addedRaw, updatedRaw, warnings);
  if (!dates) {
    return reject(sourceId, 'Invalid DateAdded and UpdatedDate');
  }
  if (!description) {
    warnings.push('Missing description');
  }

  const parsedId = Number.parseInt(sourceId, 10);
  return {
    kind: 'ok',
    row: {
      sourceId: Number.isNaN(parsedId) ? null : parsedId,
      upcCode,
      upcDescription: description || null,
      categoryCode,
      subcategoryCode,
      dateAdded: dates.added,
      updatedDate: dates.updated,
      addedBy,
      modifiedBy,
      warnings,
    },
  };
}
