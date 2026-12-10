import { createOrderSchema, objectIdSchema } from '@comanda/shared';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../errors.js';
import { parseParam, validateBody } from '../middleware/validate.js';
import { createOrder, getTrackedOrder } from '../services/orders.js';

export function createOrdersRouter(options: { maxOrdersPerMinute: number }) {
  const router = Router();

  // Límite por IP para frenar abusos. Es generoso a propósito: en un local, todos los
  // celulares conectados al mismo wifi salen a internet con la misma IP.
  const orderLimiter = rateLimit({
    windowMs: 60_000,
    limit: options.maxOrdersPerMinute,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new HttpError(429, 'TOO_MANY_REQUESTS', 'Demasiados pedidos seguidos; esperá un poco')),
  });

  router.post('/', orderLimiter, validateBody(createOrderSchema), async (req, res) => {
    res.status(201).json(await createOrder(req.body));
  });

  // El token va en una cabecera y no en la URL: las URLs quedan en logs e historiales.
  router.get('/:id', async (req, res) => {
    const id = parseParam(objectIdSchema, req.params.id);
    res.json(await getTrackedOrder(id, req.get('x-order-token')));
  });

  return router;
}
