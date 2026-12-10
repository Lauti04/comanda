import { APP_NAME } from '@comanda/shared';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { eventsRouter } from './routes/events.js';
import { createOrdersRouter } from './routes/orders.js';
import { publicRouter } from './routes/public.js';

export interface AppOptions {
  /** Detrás de nginx: confiar en X-Forwarded-For para conocer la IP real del cliente. */
  trustProxy?: boolean;
  maxOrdersPerMinute?: number;
}

/**
 * Crea la app de Express sin abrir ningún puerto.
 * Así los tests pueden usarla directamente con Supertest.
 */
export function createApp(options: AppOptions = {}) {
  const app = express();

  if (options.trustProxy) app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', name: APP_NAME });
  });

  app.use('/api/public', publicRouter);
  app.use(
    '/api/orders',
    createOrdersRouter({ maxOrdersPerMinute: options.maxOrdersPerMinute ?? 30 }),
  );
  app.use('/api/events', eventsRouter);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
