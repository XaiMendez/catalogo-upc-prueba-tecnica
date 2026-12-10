const formatter = new Intl.DateTimeFormat('es', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

/** Las fechas llegan en ISO 8601 UTC; se muestran en UTC para no depender del equipo. */
export function formatDate(iso: string): string {
  return `${formatter.format(new Date(iso))} UTC`;
}

/** Fecha actual en ISO 8601 UTC sin milisegundos, el formato que usa la API. */
export function nowIso(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function parseId(raw: string | undefined): number | null {
  return raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : null;
}
