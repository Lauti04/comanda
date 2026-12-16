import { LIMITS } from '@comanda/shared';

/** Alcanza para la foto a pantalla completa del tótem. */
const MAX_SIDE = 1200;

/** Medidas nuevas manteniendo la proporción. Una imagen chica no se agranda. */
export function fitWithin(width: number, height: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * Achica la foto en el navegador antes de subirla: una de 8 MB del celular queda en menos de
 * 200 KB. Al redibujarla también se pierden los datos ocultos, como la ubicación donde se sacó.
 * Devuelve null si el archivo no es una imagen que el navegador pueda leer.
 */
export async function resizeImage(file: File): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const webp = await toBlob(canvas, 'image/webp', 0.82);
  if (webp?.type === 'image/webp' && webp.size <= LIMITS.maxImageBytes) return webp;

  // Safari no genera WebP. JPEG no tiene transparencia: lo transparente queda blanco.
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  return toBlob(canvas, 'image/jpeg', 0.82);
}
