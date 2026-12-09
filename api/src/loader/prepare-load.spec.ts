import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { prepareLoad } from './prepare-load';
import type { LoadedRow } from './types';

// Valores esperados calculados con scripts/expected-counts.py a partir del CSV original,
// no con el código bajo prueba.
const CSV_PATH = join(__dirname, '..', '..', '..', 'data', 'productos.csv');

describe('prepareLoad con data/productos.csv', () => {
  const plan = prepareLoad(readFileSync(CSV_PATH, 'utf-8'));

  function bySourceId(id: number): LoadedRow | undefined {
    return plan.products.find((product) => product.sourceId === id);
  }

  it('lee las 120 filas del archivo', () => {
    expect(plan.totalRows).toBe(120);
  });

  it('carga 112 productos únicos', () => {
    expect(plan.products).toHaveLength(112);
    expect(new Set(plan.products.map((product) => product.upcCode)).size).toBe(112);
  });

  it('rechaza exactamente las filas 104, 105, 112, 113 y 114', () => {
    const ids = plan.rejected.map((rejection) => rejection.sourceId).sort();
    expect(ids).toEqual(['104', '105', '112', '113', '114']);
  });

  it('forma 5 categorías y 17 subcategorías', () => {
    expect(new Set(plan.products.map((product) => product.categoryCode)).size).toBe(5);
    expect(new Set(plan.products.map((product) => product.subcategoryCode)).size).toBe(17);
  });

  it('absorbe tres duplicados: Ids 2, 9 y 101, y 102 y 103', () => {
    expect(plan.duplicates).toHaveLength(3);
    expect(bySourceId(101)).toBeDefined();
    expect(bySourceId(9)).toBeUndefined();
    expect(bySourceId(102)).toBeDefined();
    expect(bySourceId(103)).toBeUndefined();
    expect(plan.products.filter((product) => product.sourceId === 2)).toHaveLength(1);
  });

  it('conserva los dos productos distintos que comparten el Id 50', () => {
    expect(plan.products.filter((product) => product.sourceId === 50)).toHaveLength(2);
  });

  it('todos los UPC tienen 12 dígitos', () => {
    for (const product of plan.products) {
      expect(product.upcCode).toMatch(/^\d{12}$/);
    }
  });

  it('repara la fila desplazada del Id 118', () => {
    expect(bySourceId(118)?.upcDescription).toBe('Cereal Maíz Azucarado 500g, Pack 2');
    expect(bySourceId(118)?.upcCode).toBe('930103105183');
  });

  it('interpreta la fecha 15/03/2026 10:00 del Id 116 como UTC', () => {
    expect(bySourceId(116)?.dateAdded.toISOString()).toBe('2026-03-15T10:00:00.000Z');
  });
});
