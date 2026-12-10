import type { RequestHandler } from 'express';
import type { z } from 'zod';

/**
 * Valida el body con un schema de Zod de @comanda/shared y lo reemplaza por la versión
 * ya limpia (con valores por defecto y sin campos desconocidos).
 * Si no es válido, el error llega al errorHandler, que responde 400.
 */
export function validateBody<T extends z.ZodType>(schema: T): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}

/** Lo mismo para los parámetros de la ruta (por ejemplo, :code o :id). */
export function parseParam<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  return schema.parse(value);
}
