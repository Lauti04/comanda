import { Schema } from 'mongoose';
import { LOCALES } from '@comanda/shared';

/** Subdocumento { es, en } para textos de la carta. Sin _id propio. */
export const localizedTextSchema = new Schema(
  Object.fromEntries(LOCALES.map((locale) => [locale, { type: String, trim: true }])),
  { _id: false },
);
