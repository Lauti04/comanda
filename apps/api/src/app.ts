import { APP_NAME } from '@comanda/shared';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { serveWeb } from './middleware/web.js';
import { eventsRouter } from './routes/events.js';
import { adminRouter } from './routes/admin.js';
import { createAuthRouter } from './routes/auth.js';
import { createOrdersRouter } from './routes/orders.js';
import { publicRouter } from './routes/public.js';
import { staffRouter } from './routes/staff.js';

export interface AppOptions {
  /** Cuántos proxies hay delante: de X-Forwarded-For se toma la IP que agregó el primero. */
  trustProxy?: number;
  /** Carpeta de la web compilada, si la sirve la propia API. */
  webDist?: string;
  maxOrdersPerMinute?: number;
  /** Intentos de login fallidos por IP cada 15 minutos. */
  maxLoginAttempts?: number;
}

/**
 * Crea la app de Express sin abrir ningún puerto.
 * Así los tests pueden usarla directamente con Supertest.
 */
export function createApp(options: AppOptions = {}) {
  const app = express();

  if (options.trustProxy) app.set('trust proxy', options.trustProxy);
  app.use(
    helmet({
      // La web solo carga código y estilos propios. Las fotos de la carta pueden ser de otro sitio.
      // Mismas reglas que docker/nginx.conf.
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'https:', 'data:', 'blob:'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', name: APP_NAME });
  });

  app.use('/api/public', publicRouter);
  app.use(
    '/api/orders',
    createOrdersRouter({ maxOrdersPerMinute: options.maxOrdersPerMinute ?? 30 }),
  );
  app.use('/api/auth', createAuthRouter({ maxLoginAttempts: options.maxLoginAttempts ?? 10 }));
  app.use('/api/staff', staffRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/events', eventsRouter);

  app.use('/api', notFoundHandler);
  if (options.webDist) app.use(serveWeb(options.webDist));
  app.use(errorHandler);

  return app;
}
