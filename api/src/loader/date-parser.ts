export interface ParsedDate {
  date: Date;
  /** true si el texto no venía en ISO 8601 UTC y se interpretó como UTC. */
  nonIso: boolean;
}

const ISO_UTC = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;
const DAY_FIRST = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;

function buildUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
): Date | null {
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const exact =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute &&
    date.getUTCSeconds() === second;
  return exact ? date : null;
}

/** Devuelve null si el texto no es una fecha real (por ejemplo, 2026-02-30). */
export function parseDate(text: string): ParsedDate | null {
  const iso = ISO_UTC.exec(text);
  if (iso) {
    const [, year, month, day, hour, minute, second] = iso.map(Number);
    const date = buildUtc(year, month, day, hour, minute, second);
    return date ? { date, nonIso: false } : null;
  }
  const local = DAY_FIRST.exec(text);
  if (local) {
    const [, day, month, year, hour, minute] = local.map(Number);
    const date = buildUtc(year, month, day, hour, minute, 0);
    return date ? { date, nonIso: true } : null;
  }
  return null;
}
