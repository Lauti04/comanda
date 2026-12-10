import express from 'express';
import { APP_NAME } from '@comanda/shared';

/**
 * Crea la app de Express sin abrir ningún puerto.
 * Así los tests pueden usarla directamente con Supertest.
 */
export function createApp() {
  const app = express();

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', name: APP_NAME });
  });

  return app;
}
