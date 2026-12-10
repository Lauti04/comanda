import { randomBytes } from 'node:crypto';
import { type InferSchemaType, model, Schema } from 'mongoose';

/**
 * Código aleatorio que va dentro del QR de la mesa. No es el número de mesa:
 * así nadie puede pedir a nombre de otra mesa cambiando un número en la URL.
 */
export function generateTableCode(): string {
  return randomBytes(9).toString('base64url'); // 12 caracteres URL-safe
}

const tableSchema = new Schema(
  {
    number: { type: Number, required: true, unique: true, min: 1 },
    code: { type: String, required: true, unique: true, default: generateTableCode },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type TableDoc = InferSchemaType<typeof tableSchema>;
export const Table = model('Table', tableSchema);
