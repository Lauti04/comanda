import { type InferSchemaType, model, Schema } from 'mongoose';
import { IMAGE_TYPES } from '@comanda/shared';

/**
 * Fotos subidas desde el panel. Van en MongoDB porque son pocas y livianas (la web las achica
 * antes de subirlas): así no hace falta un disco persistente ni un servicio de archivos.
 */
const imageSchema = new Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, enum: IMAGE_TYPES, required: true },
    /** SHA-256 del contenido: subir dos veces la misma foto no la duplica. */
    hash: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

export type ImageDoc = InferSchemaType<typeof imageSchema>;
export const Image = model('Image', imageSchema);
