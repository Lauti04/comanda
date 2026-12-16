import { createHash } from 'node:crypto';
import type { ImageType, UploadedImage } from '@comanda/shared';
import { HttpError, notFound } from '../errors.js';
import { Image, Product, Settings } from '../models/index.js';

const PUBLIC_PATH = '/api/public/images/';
/** Margen para quien subió una foto y todavía no guardó el producto. */
const UNUSED_AFTER_MS = 24 * 60 * 60_000;

/**
 * Tipo real según los primeros bytes. No se confía en el Content-Type que manda el navegador:
 * un HTML disfrazado de imagen se serviría desde nuestro propio dominio.
 */
export function detectImageType(data: Buffer): ImageType | null {
  const ascii = (start: number, end: number) => data.toString('latin1', start, end);
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') return 'image/png';
  return null;
}

export async function saveImage(data: unknown): Promise<UploadedImage> {
  const contentType = Buffer.isBuffer(data) ? detectImageType(data) : null;
  if (!contentType) {
    throw new HttpError(415, 'UNSUPPORTED_IMAGE', 'Subí una imagen JPG, PNG o WebP');
  }
  const hash = createHash('sha256')
    .update(data as Buffer)
    .digest('hex');
  const image = await Image.findOneAndUpdate(
    { hash },
    { $setOnInsert: { data, contentType } },
    { upsert: true, returnDocument: 'after' },
  ).select('_id');
  return { url: `${PUBLIC_PATH}${String(image!._id)}` };
}

export async function getImage(id: string) {
  const image = await Image.findById(id);
  if (!image) throw notFound('IMAGE_NOT_FOUND', 'La imagen no existe');
  return { data: image.data, contentType: image.contentType };
}

/** Borra las fotos que ya no usa ningún producto ni el logo. */
export async function deleteUnusedImages(now = Date.now()): Promise<number> {
  const [products, logos] = await Promise.all([
    Product.distinct('imageUrl'),
    Settings.distinct('logoUrl'),
  ]);
  const used = [...products, ...logos]
    .filter((url): url is string => typeof url === 'string' && url.startsWith(PUBLIC_PATH))
    .map((url) => url.slice(PUBLIC_PATH.length));
  const { deletedCount } = await Image.deleteMany({
    _id: { $nin: used.filter((id) => /^[a-f\d]{24}$/i.test(id)) },
    updatedAt: { $lt: new Date(now - UNUSED_AFTER_MS) },
  });
  return deletedCount;
}
