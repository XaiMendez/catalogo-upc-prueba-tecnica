import { normalizeRow, repairShiftedRow } from './row-normalizer';
import type { LoadedRow, RowResult } from './types';

function row(overrides: Partial<Record<number, string>> = {}): string[] {
  const base = [
    '1',
    'Leche Entera 1L',
    '778100434956',
    'LAC',
    'LAC-LEC',
    '2026-01-19T13:52:50Z',
    '2026-01-31T14:36:50Z',
    'mrivera',
    'kmartinez',
  ];
  return base.map((value, index) => overrides[index] ?? value);
}

function ok(result: RowResult): LoadedRow {
  if (result.kind !== 'ok') {
    throw new Error(`Se esperaba una fila válida y se rechazó: ${result.rejection.reason}`);
  }
  return result.row;
}

function rejectionReason(result: RowResult): string {
  if (result.kind !== 'rejected') {
    throw new Error('Se esperaba una fila rechazada');
  }
  return result.rejection.reason;
}

describe('normalizeRow', () => {
  it('acepta una fila válida sin avisos', () => {
    const loaded = ok(normalizeRow(row()));
    expect(loaded).toMatchObject({
      sourceId: 1,
      upcCode: '778100434956',
      upcDescription: 'Leche Entera 1L',
      categoryCode: 'LAC',
      subcategoryCode: 'LAC-LEC',
      addedBy: 'mrivera',
      modifiedBy: 'kmartinez',
    });
    expect(loaded.dateAdded.toISOString()).toBe('2026-01-19T13:52:50.000Z');
    expect(loaded.warnings).toEqual([]);
  });

  it('recorta espacios del UPC (Id 107)', () => {
    expect(ok(normalizeRow(row({ 2: ' 863794026546 ' }))).upcCode).toBe('863794026546');
  });

  it('rellena con ceros un UPC de 11 dígitos (Id 103) y avisa', () => {
    const loaded = ok(normalizeRow(row({ 2: '10433218194' })));
    expect(loaded.upcCode).toBe('010433218194');
    expect(loaded.warnings).toContain('UPC padded to 12 digits: 10433218194');
  });

  it('rechaza un UPC en notación científica (Id 104)', () => {
    expect(rejectionReason(normalizeRow(row({ 0: '104', 2: '4.24E+11' })))).toContain(
      'Invalid UPC',
    );
  });

  it('rechaza un UPC con una letra O en lugar de cero (Id 105)', () => {
    expect(rejectionReason(normalizeRow(row({ 2: '32871O122691' })))).toContain('Invalid UPC');
  });

  it('pasa a mayúsculas la categoría y la subcategoría (Id 108)', () => {
    const loaded = ok(normalizeRow(row({ 3: 'lac', 4: 'lac-yog' })));
    expect(loaded.categoryCode).toBe('LAC');
    expect(loaded.subcategoryCode).toBe('LAC-YOG');
  });

  it('rechaza una subcategoría de otra categoría (Id 112)', () => {
    expect(rejectionReason(normalizeRow(row({ 3: 'BEB', 4: 'LAC-LEC' })))).toContain(
      'does not belong',
    );
  });

  it('rechaza categoría o subcategoría vacías (Ids 113 y 114)', () => {
    expect(rejectionReason(normalizeRow(row({ 3: '' })))).toBe('Missing category code');
    expect(rejectionReason(normalizeRow(row({ 4: '' })))).toBe('Missing subcategory code');
  });

  it('carga una descripción vacía como null y avisa (Id 111)', () => {
    const loaded = ok(normalizeRow(row({ 1: '' })));
    expect(loaded.upcDescription).toBeNull();
    expect(loaded.warnings).toContain('Missing description');
  });

  it('reemplaza una fecha de alta inexistente por la de modificación (Id 115)', () => {
    const loaded = ok(normalizeRow(row({ 5: '2026-02-30T10:00:00Z' })));
    expect(loaded.dateAdded.toISOString()).toBe(loaded.updatedDate.toISOString());
    expect(loaded.warnings.join(' ')).toContain('Invalid DateAdded');
  });

  it('avisa si la modificación es anterior al alta (Id 117)', () => {
    const loaded = ok(normalizeRow(row({ 5: '2026-06-20T10:00:00Z', 6: '2026-01-05T09:00:00Z' })));
    expect(loaded.warnings).toContain('UpdatedDate is earlier than DateAdded');
  });

  it('rechaza una fila sin ninguna fecha válida', () => {
    expect(rejectionReason(normalizeRow(row({ 5: 'x', 6: 'y' })))).toBe(
      'Invalid DateAdded and UpdatedDate',
    );
  });

  it('rechaza una fila con un número de columnas inesperado', () => {
    expect(rejectionReason(normalizeRow(['1', 'solo', 'tres']))).toContain('columns');
  });
});

describe('repairShiftedRow', () => {
  it('une la descripción partida por una coma sin comillas (Id 118)', () => {
    const shifted = [
      '118',
      'Cereal Maíz Azucarado 500g',
      ' Pack 2',
      '930103105183',
      'SNK',
      'SNK-GAL',
      '2026-03-10T15:20:00Z',
      '2026-04-02T18:45:00Z',
      'jlopez',
      'jlopez',
    ];
    const repaired = repairShiftedRow(shifted);
    expect(repaired).toHaveLength(9);
    expect(repaired[1]).toBe('Cereal Maíz Azucarado 500g, Pack 2');
    expect(repaired[2]).toBe('930103105183');
  });

  it('no toca una fila de 9 columnas', () => {
    expect(repairShiftedRow(row())).toEqual(row());
  });

  it('no repara una fila de 10 columnas cuando el desplazamiento es ambiguo', () => {
    const ambiguous = [...row(), 'extra'];
    expect(repairShiftedRow(ambiguous)).toEqual(ambiguous);
  });
});
