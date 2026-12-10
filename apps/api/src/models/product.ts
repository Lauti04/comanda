import { type InferSchemaType, model, Schema } from 'mongoose';
import { ALLERGENS, PRODUCT_TAGS } from '@comanda/shared';
import { localizedTextSchema } from './localized-text.js';

// Las opciones van embebidas en el producto: se leen y se editan siempre juntas.
// Cada opción y cada grupo tiene su propio _id, que es lo que manda el cliente al pedir.
const optionSchema = new Schema({
  name: { type: localizedTextSchema, required: true },
  priceDeltaCents: { type: Number, default: 0, min: 0 },
  available: { type: Boolean, default: true },
});

const optionGroupSchema = new Schema({
  name: { type: localizedTextSchema, required: true },
  minSelect: { type: Number, required: true, min: 0 },
  maxSelect: { type: Number, required: true, min: 1 },
  options: { type: [optionSchema], default: [] },
});

const productSchema = new Schema(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    name: { type: localizedTextSchema, required: true },
    description: localizedTextSchema,
    priceCents: { type: Number, required: true, min: 0 },
    imageUrl: String,
    allergens: { type: [String], enum: ALLERGENS, default: [] },
    tags: { type: [String], enum: PRODUCT_TAGS, default: [] },
    available: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    optionGroups: { type: [optionGroupSchema], default: [] },
  },
  { timestamps: true },
);

productSchema.index({ categoryId: 1, sortOrder: 1 });

export type ProductDoc = InferSchemaType<typeof productSchema>;
export const Product = model('Product', productSchema);
