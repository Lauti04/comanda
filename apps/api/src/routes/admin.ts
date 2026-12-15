import {
  availabilityInputSchema,
  categoryInputSchema,
  dateSchema,
  objectIdSchema,
  productInputSchema,
  reorderInputSchema,
  settingsInputSchema,
  tableInputSchema,
} from '@comanda/shared';
import { type Request, Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { parseParam, validateBody } from '../middleware/validate.js';
import * as menu from '../services/admin-menu.js';
import * as tables from '../services/admin-tables.js';
import { getOrdersByDate } from '../services/orders.js';
import { getAdminSettings, updateSettings } from '../services/settings.js';

/** Panel de administración. Todo acá exige el rol admin. */
export const adminRouter = Router();

adminRouter.use(requireAuth('admin'));

const idParam = (req: Request) => parseParam(objectIdSchema, req.params.id);

// --- Carta ---

adminRouter.get('/menu', async (_req, res) => {
  res.json(await menu.getAdminMenu());
});

// Las rutas /order van antes que /:id para que "order" no se tome como un id.
adminRouter.put('/categories/order', validateBody(reorderInputSchema), async (req, res) => {
  await menu.reorder('categories', req.body.ids);
  res.status(204).end();
});

adminRouter.post('/categories', validateBody(categoryInputSchema), async (req, res) => {
  res.status(201).json(await menu.createCategory(req.body));
});

adminRouter.put('/categories/:id', validateBody(categoryInputSchema), async (req, res) => {
  await menu.updateCategory(idParam(req), req.body);
  res.status(204).end();
});

adminRouter.delete('/categories/:id', async (req, res) => {
  await menu.deleteCategory(idParam(req));
  res.status(204).end();
});

adminRouter.put('/products/order', validateBody(reorderInputSchema), async (req, res) => {
  await menu.reorder('products', req.body.ids);
  res.status(204).end();
});

adminRouter.post('/products', validateBody(productInputSchema), async (req, res) => {
  res.status(201).json(await menu.createProduct(req.body));
});

adminRouter.put('/products/:id', validateBody(productInputSchema), async (req, res) => {
  res.json(await menu.updateProduct(idParam(req), req.body));
});

adminRouter.patch(
  '/products/:id/availability',
  validateBody(availabilityInputSchema),
  async (req, res) => {
    await menu.setProductAvailability(idParam(req), req.body.available);
    res.status(204).end();
  },
);

adminRouter.delete('/products/:id', async (req, res) => {
  await menu.deleteProduct(idParam(req));
  res.status(204).end();
});

// --- Mesas ---

adminRouter.get('/tables', async (_req, res) => {
  res.json(await tables.listTables());
});

adminRouter.post('/tables', validateBody(tableInputSchema), async (req, res) => {
  res.status(201).json(await tables.createTable(req.body));
});

adminRouter.put('/tables/:id', validateBody(tableInputSchema), async (req, res) => {
  res.json(await tables.updateTable(idParam(req), req.body));
});

adminRouter.post('/tables/:id/code', async (req, res) => {
  res.json(await tables.renewTableCode(idParam(req)));
});

adminRouter.delete('/tables/:id', async (req, res) => {
  await tables.deleteTable(idParam(req));
  res.status(204).end();
});

// --- Pedidos y ajustes ---

adminRouter.get('/orders', async (req, res) => {
  const date = parseParam(dateSchema.optional(), req.query.date);
  res.json(await getOrdersByDate(date));
});

adminRouter.get('/settings', async (_req, res) => {
  res.json(await getAdminSettings());
});

adminRouter.put('/settings', validateBody(settingsInputSchema), async (req, res) => {
  res.json(await updateSettings(req.body));
});
