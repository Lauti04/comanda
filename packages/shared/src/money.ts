/**
 * Formatea céntimos como moneda según el idioma: 1250 → "12,50 €" (es) o "€12.50" (en).
 * Los precios se guardan siempre como enteros para evitar errores de redondeo.
 */
export function formatPrice(cents: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(cents / 100);
}
