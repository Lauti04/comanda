import { LOCALES, type Locale } from './constants.js';

/** Texto de contenido (nombre de producto, categoría…) en uno o más idiomas. */
export type LocalizedText = Partial<Record<Locale, string>>;

/**
 * Devuelve el texto en el idioma pedido. Si falta, prueba el idioma por defecto
 * del local y después cualquier idioma que tenga contenido.
 */
export function localize(text: LocalizedText, locale: Locale, fallback: Locale = 'es'): string {
  return text[locale] || text[fallback] || LOCALES.map((l) => text[l]).find(Boolean) || '';
}
