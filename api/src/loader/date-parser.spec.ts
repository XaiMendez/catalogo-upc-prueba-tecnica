import { parseDate } from './date-parser';

describe('parseDate', () => {
  it('lee una fecha ISO 8601 UTC', () => {
    const parsed = parseDate('2026-01-15T14:30:00Z');
    expect(parsed?.date.toISOString()).toBe('2026-01-15T14:30:00.000Z');
    expect(parsed?.nonIso).toBe(false);
  });

  it('lee dd/MM/yyyy HH:mm como UTC y lo marca como no ISO', () => {
    const parsed = parseDate('15/03/2026 10:00');
    expect(parsed?.date.toISOString()).toBe('2026-03-15T10:00:00.000Z');
    expect(parsed?.nonIso).toBe(true);
  });

  it('rechaza un día que no existe (30 de febrero)', () => {
    expect(parseDate('2026-02-30T10:00:00Z')).toBeNull();
  });

  it('rechaza una hora fuera de rango', () => {
    expect(parseDate('2026-01-15T25:00:00Z')).toBeNull();
  });

  it('rechaza texto que no es una fecha', () => {
    expect(parseDate('SNK-GAL')).toBeNull();
    expect(parseDate('2026-01-15T14:30:00')).toBeNull();
    expect(parseDate('')).toBeNull();
  });
});
