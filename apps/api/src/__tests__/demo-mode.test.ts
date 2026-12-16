import type { AdminMenuResponse, SettingsInput } from '@comanda/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadEnv } from '../config/env.js';
import { seedDemoData } from '../seed/seed.js';

const app = createApp();

const demoLogin = async (role: 'admin' | 'kitchen') => {
  const res = await request(app).post('/api/auth/demo').send({ role });
  return { status: res.status, cookie: res.get('Set-Cookie')?.[0]?.split(';')[0] ?? '' };
};

describe('modo demo', () => {
  let cookie: string;

  beforeAll(() => void loadEnv({ ...process.env, DEMO_MODE: 'true' }));
  afterAll(() => void loadEnv());
  beforeEach(async () => {
    await seedDemoData();
    cookie = (await demoLogin('admin')).cookie;
  });

  const call = (method: 'get' | 'post' | 'put' | 'delete', path: string, body?: object) =>
    request(app)[method](`/api/admin${path}`).set('Cookie', cookie).send(body);

  it('se entra con cada rol sin contraseña, y la web sabe que es la demo', async () => {
    expect((await call('get', '/orders')).status).toBe(200);
    expect((await demoLogin('kitchen')).status).toBe(200);
    const settings = await request(app).get('/api/public/settings');
    expect(settings.body.demo).toEqual({ resetMinutes: 60 });
    expect((await call('get', '/settings')).body).not.toHaveProperty('demo');
  });

  it('restablecer los datos no corta la sesión de quien está probando', async () => {
    await seedDemoData();
    expect((await call('get', '/menu')).status).toBe(200);
  });

  it('no deja tocar usuarios ni subir fotos', async () => {
    const user = { email: 'x@test.local', password: 'clave-larga-1', role: 'admin' };
    const id = 'f'.repeat(24);

    const responses = [
      await call('post', '/users', user),
      await call('put', `/users/${id}`, { role: 'admin' }),
      await call('delete', `/users/${id}`),
      await call('post', '/images'),
    ];

    expect(responses.map((r) => r.body.error.code)).toEqual(Array(4).fill('DEMO_LOCKED'));
  });

  it('permite editar, pero no poner enlaces externos', async () => {
    const settings = (await call('get', '/settings')).body as SettingsInput;
    const menu = (await call('get', '/menu')).body as AdminMenuResponse;
    const product = menu.categories[0]!.products[0]!;

    expect((await call('put', '/settings', { ...settings, venueName: 'Otro' })).status).toBe(200);
    for (const change of [
      { reviewUrl: 'https://malo.example' },
      { logoUrl: 'https://malo.example/x.png' },
      { logoUrl: '//malo.example/x.png' },
    ]) {
      const res = await call('put', '/settings', { ...settings, ...change });
      expect([400, 403]).toContain(res.status);
    }
    const path = `/products/${product.id}`;
    expect((await call('put', path, { ...product, priceCents: 100 })).status).toBe(200);
    const external = await call('put', path, { ...product, imageUrl: 'https://malo.example/x' });
    expect(external.status).toBe(403);
  });
});

describe('fuera del modo demo', () => {
  it('la entrada sin contraseña no existe', async () => {
    await seedDemoData();
    expect(await demoLogin('admin')).toEqual({ status: 404, cookie: '' });
    expect((await request(app).get('/api/public/settings')).body).not.toHaveProperty('demo');
  });
});
