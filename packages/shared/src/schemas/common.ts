import { z } from 'zod';
import { LIMITS, LOCALES } from '../constants.js';

/** Id de MongoDB: 24 caracteres hexadecimales. */
export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Id inválido');

/** Precio en céntimos: entero, nunca negativo. */
export const priceCentsSchema = z.int().min(0).max(LIMITS.maxPriceCents);

/**
 * Texto en varios idiomas. Ninguno es obligatorio por separado, pero tiene que haber al menos uno:
 * así un local que solo trabaja en inglés no está obligado a cargar todo en español.
 */
export function localizedTextSchema(maxLength: number) {
  const text = z.string().trim().max(maxLength).optional();
  return z
    .object(
      Object.fromEntries(LOCALES.map((l) => [l, text])) as Record<
        (typeof LOCALES)[number],
        typeof text
      >,
    )
    .refine((value) => LOCALES.some((l) => value[l]), {
      message: 'Escribí el texto en al menos un idioma',
    });
}

/** URL absoluta (https://…) o ruta de un archivo servido por la propia app (/images/…). */
export const imageUrlSchema = z.union([
  z.url({ protocol: /^https?$/ }),
  z.string().regex(/^\/[\w\-./]+$/, 'Ruta inválida'),
]);

/** Array sin repetidos: útil para alérgenos, etiquetas y tipos de servicio. */
export function uniqueArray<T extends z.ZodType>(item: T) {
  return z.array(item).refine((list) => new Set(list).size === list.length, {
    message: 'Hay valores repetidos',
  });
}

/** Fecha de calendario YYYY-MM-DD (el "día" del local, sin hora). */
export const dateSchema = z.iso.date();
