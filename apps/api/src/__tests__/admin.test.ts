import type { AdminMenuResponse, AdminOrdersResponse, MenuProduct } from '@comanda/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createCategory, createProduct, createTable, loginAs } from './factories.js';

const app = createApp({ maxOrdersPerMinute: 1000 });
const MISSING_ID = 'f'.repeat(24);

let cookie: string;
beforeEach(async () => {
  cookie = await loginAs(app, 'admin');
});

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
const call = (method: Method, path: string, body?: object) =>
  request(app)[method](`/api/admin${path}`).set('Cookie', cookie).send(body);

describe('permisos', () => {
  it('sin sesión responde 401 y con el rol de cocina 403', async () => {
    const kitchen = await loginAs(app, 'kitchen');

    expect((await request(app).get('/api/admin/menu')).status).toBe(401);
    const res = await request(app).get('/api/admin/menu').set('Cookie', kitchen);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('carta', () => {
  it('incluye categorías vacías y desactivadas', async () => {
    await createCategory({ name: { es: 'Vacía' } });
    await createCategory({ name: { es: 'Apagada' }, active: false, sortOrder: 1 });

    const { categories } = (await call('get', '/menu')).body as AdminMenuResponse;

    expect(categories.map((c) => [c.name.es, c.active])).toEqual([
      ['Vacía', true],
      ['Apagada', false],
    ]);
  });

  it('crea, edita y borra una categoría', async () => {
    const created = await call('post', '/categories', { name: { es: 'Cafés' }, icon: '☕' });
    expect(created.status).toBe(201);
    const path = `/categories/${created.body.id}`;

    expect((await call('put', path, { name: { es: 'Café' }, active: false })).status).toBe(204);
    const { categories } = (await call('get', '/menu')).body as AdminMenuResponse;
    expect(categories[0]).toMatchObject({ name: { es: 'Café' }, active: false });
    expect(categories[0]!.icon).toBeUndefined();

    expect((await call('delete', path)).status).toBe(204);
    expect((await call('delete', path)).status).toBe(404);
  });

  it('no borra una categoría con productos', async () => {
    const category = await createCategory();
    await createProduct(category._id);

    const res = await call('delete', `/categories/${category._id}`);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CATEGORY_NOT_EMPTY');
  });

  it('al editar un producto conserva los ids de sus opciones y quita lo que se vació', async () => {
    const category = await createCategory();
    const created = await call('post', '/products', {
      categoryId: String(category._id),
      name: { es: 'Café' },
      description: { es: 'Recién molido' },
      priceCents: 150,
      optionGroups: [
        {
          name: { es: 'Tamaño' },
          minSelect: 1,
          maxSelect: 1,
          options: [{ name: { es: 'Chico' } }, { name: { es: 'Grande' }, priceDeltaCents: 50 }],
        },
      ],
    });
    expect(created.status).toBe(201);
    const product = created.body as MenuProduct;
    const group = product.optionGroups[0]!;

    const updated = await call('put', `/products/${product.id}`, {
      ...product,
      description: undefined,
      priceCents: 180,
      optionGroups: [{ ...group, options: [...group.options, { name: { es: 'Enorme' } }] }],
    });

    expect(updated.status).toBe(200);
    const result = updated.body as MenuProduct;
    expect(result.priceCents).toBe(180);
    expect(result.description).toBeUndefined();
    expect(result.optionGroups[0]!.id).toBe(group.id);
    expect(result.optionGroups[0]!.options.slice(0, 2).map((o) => o.id)).toEqual(
      group.options.map((o) => o.id),
    );
    expect(result.optionGroups[0]!.options).toHaveLength(3);
  });

  it('rechaza un producto inválido o de una categoría inexistente', async () => {
    const base = { name: { es: 'X' }, priceCents: 100 };

    const negative = await call('post', '/products', {
      ...base,
      categoryId: MISSING_ID,
      priceCents: -1,
    });
    const orphan = await call('post', '/products', { ...base, categoryId: MISSING_ID });

    expect(negative.body.error.code).toBe('VALIDATION_ERROR');
    expect(orphan.body.error.code).toBe('CATEGORY_NOT_FOUND');
  });

  it('marcar como agotado se ve en la carta pública', async () => {
    const category = await createCategory();
    const product = await createProduct(category._id);

    await call('patch', `/products/${product._id}/availability`, { available: false });

    const menu = await request(app).get('/api/public/menu');
    expect(menu.body.categories[0].products[0].available).toBe(false);
    expect(
      (await call('patch', `/products/${MISSING_ID}/availability`, { available: true })).status,
    ).toBe(404);
  });

  it('reordena los productos', async () => {
    const category = await createCategory();
    const a = await createProduct(category._id, { name: { es: 'A' }, sortOrder: 0 });
    const b = await createProduct(category._id, { name: { es: 'B' }, sortOrder: 1 });

    const res = await call('put', '/products/order', { ids: [String(b._id), String(a._id)] });

    expect(res.status).toBe(204);
    const { categories } = (await call('get', '/menu')).body as AdminMenuResponse;
    expect(categories[0]!.products.map((p) => p.name.es)).toEqual(['B', 'A']);
  });
});

describe('mesas', () => {
  it('crea una mesa con código propio y no permite repetir el número', async () => {
    const first = await call('post', '/tables', { number: 7 });
    const repeated = await call('post', '/tables', { number: 7 });

    expect(first.status).toBe(201);
    expect(first.body.code).toMatch(/^[\w-]{12}$/);
    expect(repeated.status).toBe(409);
    expect(repeated.body.error.code).toBe('TABLE_NUMBER_TAKEN');
  });

  it('renovar el código invalida el QR anterior', async () => {
    const table = await createTable({ number: 3, code: 'codigo-viejo' });

    const res = await call('post', `/tables/${table._id}/code`);

    expect((await request(app).get('/api/public/tables/codigo-viejo')).status).toBe(404);
    expect((await request(app).get(`/api/public/tables/${res.body.code}`)).body.number).toBe(3);
  });

  it('desactivar una mesa apaga su QR, y se puede borrar', async () => {
    const table = await createTable({ number: 3, code: 'mesa-tres' });

    await call('put', `/tables/${table._id}`, { number: 3, active: false });
    expect((await request(app).get('/api/public/tables/mesa-tres')).status).toBe(404);

    expect((await call('delete', `/tables/${table._id}`)).status).toBe(204);
    expect((await call('get', '/tables')).body).toEqual([]);
  });
});

describe('ajustes', () => {
  it('guarda los cambios, los publica y permite quitar los opcionales', async () => {
    const current = (await call('get', '/settings')).body;

    const saved = await call('put', '/settings', {
      ...current,
      venueName: 'Café Central',
      primaryColor: '#0f766e',
      reviewUrl: 'https://example.com/resena',
    });
    expect(saved.status).toBe(200);
    expect((await request(app).get('/api/public/settings')).body).toMatchObject({
      venueName: 'Café Central',
      primaryColor: '#0f766e',
      reviewUrl: 'https://example.com/resena',
    });

    await call('put', '/settings', { ...saved.body, reviewUrl: undefined });
    const publicSettings = (await request(app).get('/api/public/settings')).body;
    expect(publicSettings.reviewUrl).toBeUndefined();
    expect(publicSettings.kitchen).toBeUndefined();
  });

  it('rechaza un color inválido', async () => {
    const current = (await call('get', '/settings')).body;

    expect((await call('put', '/settings', { ...current, primaryColor: 'rojo' })).status).toBe(400);
  });
});

describe('pedidos del día', () => {
  it('devuelve los pedidos de hoy con el resumen, y vacío en otra fecha', async () => {
    const category = await createCategory();
    const product = await createProduct(category._id, { priceCents: 650 });
    for (const quantity of [1, 2]) {
      await request(app)
        .post('/api/orders')
        .send({
          channel: 'kiosk',
          serviceType: 'takeaway',
          items: [{ productId: String(product._id), quantity }],
        });
    }

    const today = (await call('get', '/orders')).body as AdminOrdersResponse;
    const past = (await call('get', '/orders?date=2020-01-01')).body as AdminOrdersResponse;

    expect(today.orders.map((o) => o.number)).toEqual([2, 1]);
    expect(today.stats).toMatchObject({ orders: 2, revenueCents: 1950, averageTicketCents: 975 });
    expect(past).toMatchObject({ date: '2020-01-01', orders: [] });
    expect((await call('get', '/orders?date=ayer')).status).toBe(400);
  });
});
