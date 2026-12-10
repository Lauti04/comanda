import { type InferSchemaType, model, Schema } from 'mongoose';
import { localizedTextSchema } from './localized-text.js';

const categorySchema = new Schema(
  {
    name: { type: localizedTextSchema, required: true },
    icon: String,
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

categorySchema.index({ active: 1, sortOrder: 1 });

export type CategoryDoc = InferSchemaType<typeof categorySchema>;
export const Category = model('Category', categorySchema);
