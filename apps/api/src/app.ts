import { APP_NAME } from '@comanda/shared';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { publicRouter } from './routes/public.js';

/**
 * Crea la app de Express sin abrir ningún puerto.
 * Así los tests pueden usarla directamente con Supertest.
 */
export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', name: APP_NAME });
  });

  app.use('/api/public', publicRouter);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
