import type { RequestHandler } from 'express';
import { getEnv } from '../config/env.js';
import { HttpError } from '../errors.js';
import { DEMO_SETTINGS } from '../seed/demo-data.js';

const locked = () =>
  new HttpError(403, 'DEMO_LOCKED', 'Esta acción está desactivada en la demo pública');

/**
 * En la demo pública cualquiera entra como admin. Se puede probar casi todo, pero no lo que
 * serviría para publicar contenido ajeno o dejar afuera a los demás visitantes.
 */
export const blockInDemo: RequestHandler = (_req, _res, next) => {
  if (getEnv().DEMO_MODE) throw locked();
  next();
};

/** En la demo, las imágenes solo pueden ser de la propia app y el enlace de reseñas es fijo. */
export const blockExternalLinksInDemo: RequestHandler = (req, _res, next) => {
  if (getEnv().DEMO_MODE) {
    const { imageUrl, logoUrl, reviewUrl } = req.body as Record<string, string | undefined>;
    const external = [imageUrl, logoUrl].some((url) => url && !/^\/(?!\/)/.test(url));
    if (external || (reviewUrl && reviewUrl !== DEMO_SETTINGS.reviewUrl)) throw locked();
  }
  next();
};
