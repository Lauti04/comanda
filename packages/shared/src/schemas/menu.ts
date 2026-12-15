import { z } from 'zod';
import { ALLERGENS, LIMITS, PRODUCT_TAGS } from '../constants.js';
import {
  imageUrlSchema,
  localizedTextSchema,
  objectIdSchema,
  priceCentsSchema,
  uniqueArray,
} from './common.js';

export const categoryInputSchema = z.object({
  name: localizedTextSchema(40),
  icon: z.string().trim().max(8).optional(),
  active: z.boolean().default(true),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const optionInputSchema = z.object({
  /** Presente al editar una opción existente; así los pedidos en curso no pierden la referencia. */
  id: objectIdSchema.optional(),
  name: localizedTextSchema(60),
  priceDeltaCents: priceCentsSchema.default(0),
  available: z.boolean().default(true),
});

/**
 * Grupo de opciones de un producto. Ejemplos:
 * - "Tamaño": elegir exactamente 1 (min 1, max 1).
 * - "Salsas": hasta 2 (min 0, max 2).
 * - "Extras": hasta 5, cada uno con su precio.
 */
export const optionGroupInputSchema = z
  .object({
    id: objectIdSchema.optional(),
    name: localizedTextSchema(60),
    minSelect: z.int().min(0).max(LIMITS.maxOptionsPerGroup),
    maxSelect: z.int().min(1).max(LIMITS.maxOptionsPerGroup),
    options: z.array(optionInputSchema).min(1).max(LIMITS.maxOptionsPerGroup),
  })
  .superRefine((group, ctx) => {
    if (group.minSelect > group.maxSelect) {
      ctx.addIssue({
        code: 'custom',
        path: ['minSelect'],
        message: 'El mínimo no puede ser mayor que el máximo',
      });
    }
    if (group.maxSelect > group.options.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxSelect'],
        message: 'El máximo no puede superar la cantidad de opciones',
      });
    }
  });
export type OptionGroupInput = z.infer<typeof optionGroupInputSchema>;

export const productInputSchema = z.object({
  categoryId: objectIdSchema,
  name: localizedTextSchema(80),
  description: localizedTextSchema(300).optional(),
  priceCents: priceCentsSchema,
  imageUrl: imageUrlSchema.optional(),
  allergens: uniqueArray(z.enum(ALLERGENS)).default([]),
  tags: uniqueArray(z.enum(PRODUCT_TAGS)).default([]),
  available: z.boolean().default(true),
  optionGroups: z.array(optionGroupInputSchema).max(LIMITS.maxOptionGroupsPerProduct).default([]),
});
export type ProductInput = z.infer<typeof productInputSchema>;

export const availabilityInputSchema = z.object({ available: z.boolean() });

export const tableInputSchema = z.object({
  number: z.int().min(1).max(999),
  active: z.boolean().default(true),
});
export type TableInput = z.infer<typeof tableInputSchema>;

/** Nuevo orden de una lista (categorías, o productos de una categoría): todos los ids, en orden. */
export const reorderInputSchema = z.object({ ids: uniqueArray(objectIdSchema).min(1).max(500) });
export type ReorderInput = z.infer<typeof reorderInputSchema>;
