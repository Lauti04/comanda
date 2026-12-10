import {
  objectIdSchema,
  orderStatusUpdateSchema,
  type ActiveOrdersResponse,
} from '@comanda/shared';
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { parseParam, validateBody } from '../middleware/validate.js';
import { getActiveOrders, updateOrderStatus } from '../services/orders.js';
import { getSettings } from '../services/settings.js';

/** Rutas del personal: cocina y administración. */
export const staffRouter = Router();

staffRouter.use(requireAuth('admin', 'kitchen'));

staffRouter.get('/orders/active', async (_req, res) => {
  const [orders, settings] = await Promise.all([getActiveOrders(), getSettings()]);
  res.json({
    orders,
    lateAfterMinutes: settings.kitchen?.lateAfterMinutes ?? 10,
  } satisfies ActiveOrdersResponse);
});

staffRouter.patch('/orders/:id/status', validateBody(orderStatusUpdateSchema), async (req, res) => {
  const id = parseParam(objectIdSchema, req.params.id);
  res.json(await updateOrderStatus(id, req.body.status));
});
