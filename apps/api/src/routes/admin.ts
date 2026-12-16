import {
  availabilityInputSchema,
  categoryInputSchema,
  createUserSchema,
  dateSchema,
  IMAGE_TYPES,
  LIMITS,
  objectIdSchema,
  productInputSchema,
  reorderInputSchema,
  settingsInputSchema,
  tableInputSchema,
  updateUserSchema,
} from '@comanda/shared';
import express, { type Request, Router } from 'express';
import { currentUser, requireAuth } from '../middleware/auth.js';
import { blockExternalLinksInDemo, blockInDemo } from '../middleware/demo.js';
import { parseParam, validateBody } from '../middleware/validate.js';
import * as menu from '../services/admin-menu.js';
import * as tables from '../services/admin-tables.js';
import * as users from '../services/admin-users.js';
import { saveImage } from '../services/images.js';
import { getOrdersByDate } from '../services/orders.js';
import { getAdminSettings, updateSettings } from '../services/settings.js';
import { startSession } from './auth.js';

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

const productBody = [validateBody(productInputSchema), blockExternalLinksInDemo];

adminRouter.put('/products/order', validateBody(reorderInputSchema), async (req, res) => {
  await menu.reorder('products', req.body.ids);
  res.status(204).end();
});

adminRouter.post('/products', ...productBody, async (req, res) => {
  res.status(201).json(await menu.createProduct(req.body));
});

adminRouter.put('/products/:id', ...productBody, async (req, res) => {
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

adminRouter.put(
  '/settings',
  validateBody(settingsInputSchema),
  blockExternalLinksInDemo,
  async (req, res) => {
    res.json(await updateSettings(req.body));
  },
);

// --- Fotos ---

// La imagen va tal cual en el cuerpo de la request: no hace falta un formulario multipart.
const imageBody = express.raw({ type: [...IMAGE_TYPES], limit: LIMITS.maxImageBytes });

adminRouter.post('/images', blockInDemo, imageBody, async (req, res) => {
  res.status(201).json(await saveImage(req.body));
});

// --- Personal ---

adminRouter.get('/users', async (_req, res) => {
  res.json(await users.listUsers());
});

adminRouter.post('/users', blockInDemo, validateBody(createUserSchema), async (req, res) => {
  res.status(201).json(await users.createUser(req.body));
});

adminRouter.put('/users/:id', blockInDemo, validateBody(updateUserSchema), async (req, res) => {
  const session = await users.updateUser(idParam(req), req.body, currentUser(res));
  // Quien cambia su propia contraseña sigue adentro; sus otros dispositivos no.
  if (session.user.id === currentUser(res).id) startSession(res, session);
  res.json(session.user);
});

adminRouter.delete('/users/:id', blockInDemo, async (req, res) => {
  await users.deleteUser(idParam(req), currentUser(res));
  res.status(204).end();
});
