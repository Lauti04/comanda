/**
 * Formatea céntimos como moneda según el idioma: 1250 → "12,50 €" (es) o "€12.50" (en).
 * Los precios se guardan siempre como enteros para evitar errores de redondeo.
 */
export function formatPrice(cents: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(cents / 100);
}

/**
 * Convierte lo que se escribe en un campo de precio ("8,50", "8.5", "8") en céntimos.
 * Devuelve null si no es un precio válido. Trabaja con texto y no multiplica decimales,
 * para no arrastrar errores de redondeo (8.2 * 100 = 819.9999…).
 */
export function parsePrice(text: string): number | null {
  const match = /^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

/** Céntimos a texto editable, sin símbolo de moneda: 850 → "8.50". */
export function priceToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
