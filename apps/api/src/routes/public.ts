import { objectIdSchema, tableCodeSchema, type TableInfo } from '@comanda/shared';
import { Router } from 'express';
import { notFound } from '../errors.js';
import { parseParam } from '../middleware/validate.js';
import { Table } from '../models/index.js';
import { getImage } from '../services/images.js';
import { getPublicMenu } from '../services/menu.js';
import { getBoard } from '../services/orders.js';
import { getPublicSettings } from '../services/settings.js';

/** Endpoints sin login: lo que necesitan el celular del cliente y el tótem. */
export const publicRouter = Router();

publicRouter.get('/settings', async (_req, res) => {
  res.json(await getPublicSettings());
});

publicRouter.get('/menu', async (_req, res) => {
  res.json(await getPublicMenu());
});

publicRouter.get('/tables/:code', async (req, res) => {
  const code = parseParam(tableCodeSchema, req.params.code);
  const table = await Table.findOne({ code, active: true }).lean();
  if (!table) throw notFound('TABLE_NOT_FOUND', 'La mesa no existe o no está activa');

  const body: TableInfo = { number: table.number };
  res.json(body);
});

/** Fotos subidas desde el panel. Cada una tiene su propia dirección y nunca cambia. */
publicRouter.get('/images/:id', async (req, res) => {
  const image = await getImage(parseParam(objectIdSchema, req.params.id));
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type(image.contentType).send(image.data);
});

/** Pantalla de retiro: números en preparación y listos. */
publicRouter.get('/board', async (_req, res) => {
  res.json(await getBoard());
});
