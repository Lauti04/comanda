/**
 * Fecha "del local" en su zona horaria, en formato YYYY-MM-DD.
 * Un pedido a las 00:30 en Madrid cuenta para el día nuevo aunque en UTC sea el anterior,
 * así el número de retiro vuelve a #001 cuando el local cambia de día.
 */
export function businessDate(timeZone: string, now: Date = new Date()): string {
  // en-CA formatea como 2026-12-10.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
