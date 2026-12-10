import { LOCALES, type LocalizedText } from '@comanda/shared';

/** Mongo puede devolver null o '' en idiomas sin cargar: se quitan para que el front no los vea. */
export function cleanText(
  text: Partial<Record<string, string | null | undefined>> | null | undefined,
): LocalizedText {
  const result: LocalizedText = {};
  for (const locale of LOCALES) {
    const value = text?.[locale];
    if (value) result[locale] = value;
  }
  return result;
}

/** Convierte null en undefined, para que el campo no aparezca en el JSON. */
export const optional = <T>(value: T | null | undefined): T | undefined => value ?? undefined;
