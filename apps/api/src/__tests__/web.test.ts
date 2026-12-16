import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';

const dir = mkdtempSync(join(tmpdir(), 'comanda-web-'));
mkdirSync(join(dir, 'assets'));
writeFileSync(join(dir, 'index.html'), '<title>Comanda</title>');
writeFileSync(join(dir, 'assets/app-123.js'), 'console.log(1)');
afterAll(() => rmSync(dir, { recursive: true }));

describe('web servida por la API', () => {
  const app = createApp({ webDist: dir });

  it('cualquier pantalla devuelve la app, sin guardarla en caché', async () => {
    for (const path of ['/', '/kitchen', '/t/demo-mesa-01']) {
      const res = await request(app).get(path);
      expect(res.text).toContain('Comanda');
      expect(res.headers['cache-control']).toBe('no-cache');
    }
  });

  it('los archivos con hash quedan en caché y los que faltan dan 404', async () => {
    const found = await request(app).get('/assets/app-123.js');
    expect(found.headers['cache-control']).toContain('immutable');
    expect((await request(app).get('/assets/no-existe.js')).status).toBe(404);
  });

  it('una ruta de la API que no existe responde JSON, no la web', async () => {
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('no sirve archivos de fuera de la carpeta', async () => {
    const res = await request(app).get('/..%2f..%2f..%2fetc/passwd');
    expect(res.text).not.toContain('root:');
  });
});
