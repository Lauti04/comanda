import { join } from 'node:path';
import express, { Router } from 'express';
import { notFoundHandler } from './error-handler.js';

/**
 * Sirve la web ya compilada desde la propia API, para publicar todo en un solo contenedor.
 * Con Docker Compose no se usa: de eso se ocupa nginx (docker/nginx.conf), con las mismas reglas.
 */
export function serveWeb(dir: string) {
  const router = Router();
  // Los archivos de assets/ llevan un hash en el nombre: se pueden guardar para siempre.
  router.use(
    '/assets',
    express.static(join(dir, 'assets'), { immutable: true, maxAge: '1y' }),
    notFoundHandler,
  );
  // index.html y el service worker se revalidan siempre, para que una versión nueva llegue enseguida.
  router.use(
    express.static(dir, { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }),
  );
  // Cualquier otra ruta es una pantalla de la app.
  router.get('/{*path}', (_req, res) => {
    res.sendFile(join(dir, 'index.html'), { headers: { 'Cache-Control': 'no-cache' } });
  });
  return router;
}
