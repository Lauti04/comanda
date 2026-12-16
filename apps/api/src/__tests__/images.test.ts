import { LIMITS } from '@comanda/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { Image } from '../models/index.js';
import { deleteUnusedImages } from '../services/images.js';
import { createCategory, createProduct, loginAs } from './factories.js';

const app = createApp();
/** PNG válido de 1×1 píxel. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

let cookie: string;
beforeEach(async () => {
  cookie = await loginAs(app, 'admin');
});

const upload = (data: Buffer, type = 'image/png') =>
  request(app).post('/api/admin/images').set('Cookie', cookie).set('Content-Type', type).send(data);

describe('fotos de la carta', () => {
  it('sube una foto y la sirve sin login, en caché para siempre', async () => {
    const { status, body } = await upload(PNG);
    expect(status).toBe(201);

    const image = await request(app).get(body.url);

    expect(image.status).toBe(200);
    expect(image.headers['content-type']).toBe('image/png');
    expect(image.headers['cache-control']).toContain('immutable');
    expect(image.headers['x-content-type-options']).toBe('nosniff');
    expect(image.body).toEqual(PNG);
  });

  it('usa el tipo real del archivo, no el que dice el navegador', async () => {
    const html = await upload(Buffer.from('<script>alert(1)</script>'), 'image/png');
    const svg = await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'));
    const mislabelled = await upload(PNG, 'image/jpeg');

    expect([html.status, svg.status]).toEqual([415, 415]);
    expect((await request(app).get(mislabelled.body.url)).headers['content-type']).toBe(
      'image/png',
    );
  });

  it('rechaza archivos grandes y pedidos sin permiso', async () => {
    const big = await upload(Buffer.concat([PNG, Buffer.alloc(LIMITS.maxImageBytes)]));
    const anonymous = await request(app)
      .post('/api/admin/images')
      .set('Content-Type', 'image/png')
      .send(PNG);

    expect(big.status).toBe(413);
    expect(anonymous.status).toBe(401);
  });

  it('la misma foto no se guarda dos veces', async () => {
    const [first, second] = [await upload(PNG), await upload(PNG)];
    expect(first.body.url).toBe(second.body.url);
    expect(await Image.countDocuments()).toBe(1);
  });

  it('limpia las fotos sin usar, pero no las que están en un producto ni las recién subidas', async () => {
    const used = (await upload(PNG)).body.url as string;
    const unused = (await upload(Buffer.concat([PNG, Buffer.from('x')]))).body.url as string;
    await createProduct((await createCategory())._id, { imageUrl: used });

    expect(await deleteUnusedImages()).toBe(0);
    expect(await deleteUnusedImages(Date.now() + 2 * 24 * 60 * 60_000)).toBe(1);

    expect((await request(app).get(used)).status).toBe(200);
    expect((await request(app).get(unused)).status).toBe(404);
  });
});
