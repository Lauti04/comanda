import type { MenuResponse } from '@comanda/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { Settings } from '../models/index.js';
import { createCategory, createProduct, createTable } from './factories.js';

const app = createApp();

describe('GET /api/public/settings', () => {
  it('crea y devuelve la configuración por defecto si no existe', async () => {
    const res = await request(app).get('/api/public/settings');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      venueName: 'Mi local',
      currency: 'EUR',
      defaultLocale: 'es',
      locales: ['es', 'en'],
      acceptingOrders: true,
      kiosk: { idleSeconds: 60, warningSeconds: 15 },
    });
    expect(await Settings.countDocuments()).toBe(1);
  });

  it('no crea una segunda configuración con requests simultáneos', async () => {
    await Promise.all(Array.from({ length: 5 }, () => request(app).get('/api/public/settings')));

    expect(await Settings.countDocuments()).toBe(1);
  });

  it('no expone la configuración interna de cocina', async () => {
    const res = await request(app).get('/api/public/settings');

    expect(res.body).not.toHaveProperty('kitchen');
    expect(res.body).not.toHaveProperty('_id');
  });
});

describe('GET /api/public/menu', () => {
  it('devuelve categorías activas con sus productos, en orden', async () => {
    const drinks = await createCategory({ name: { es: 'Bebidas' }, sortOrder: 2 });
    const kebabs = await createCategory({ name: { es: 'Kebabs' }, sortOrder: 1 });
    await createProduct(kebabs._id, { name: { es: 'Dürüm' }, sortOrder: 2 });
    await createProduct(kebabs._id, { name: { es: 'Pita' }, sortOrder: 1 });
    await createProduct(drinks._id, { name: { es: 'Agua' } });

    const res = await request(app).get('/api/public/menu');
    const body = res.body as MenuResponse;

    expect(res.status).toBe(200);
    expect(body.categories.map((c) => c.name.es)).toEqual(['Kebabs', 'Bebidas']);
    expect(body.categories[0]?.products.map((p) => p.name.es)).toEqual(['Pita', 'Dürüm']);
  });

  it('oculta categorías inactivas y categorías sin productos', async () => {
    const hidden = await createCategory({ name: { es: 'Oculta' }, active: false });
    await createProduct(hidden._id);
    await createCategory({ name: { es: 'Vacía' } });

    const res = await request(app).get('/api/public/menu');

    expect(res.body).toEqual({ categories: [] });
  });

  it('incluye los productos agotados marcados como no disponibles', async () => {
    const category = await createCategory();
    await createProduct(category._id, { available: false });

    const res = await request(app).get('/api/public/menu');

    expect(res.body.categories[0].products[0].available).toBe(false);
  });

  it('devuelve ids como texto y las opciones listas para calcular el precio', async () => {
    const category = await createCategory();
    await createProduct(category._id, {
      description: { es: 'Con ensalada' },
      optionGroups: [
        {
          name: { es: 'Carne', en: 'Meat' },
          minSelect: 1,
          maxSelect: 1,
          options: [{ name: { es: 'Pollo' } }, { name: { es: 'Ternera' }, priceDeltaCents: 50 }],
        },
      ],
    });

    const res = await request(app).get('/api/public/menu');
    const product = (res.body as MenuResponse).categories[0]!.products[0]!;

    expect(product).toMatchObject({
      id: expect.stringMatching(/^[a-f\d]{24}$/),
      categoryId: String(category._id),
      name: { es: 'Kebab', en: 'Kebab' },
      description: { es: 'Con ensalada' },
      priceCents: 650,
      allergens: [],
      tags: [],
      available: true,
      optionGroups: [
        {
          id: expect.stringMatching(/^[a-f\d]{24}$/),
          name: { es: 'Carne', en: 'Meat' },
          minSelect: 1,
          maxSelect: 1,
          options: [
            { name: { es: 'Pollo' }, priceDeltaCents: 0, available: true },
            { name: { es: 'Ternera' }, priceDeltaCents: 50, available: true },
          ],
        },
      ],
    });
    expect(product).not.toHaveProperty('_id');
  });
});

describe('GET /api/public/tables/:code', () => {
  it('devuelve el número de una mesa activa', async () => {
    await createTable({ number: 7, code: 'mesa-siete' });

    const res = await request(app).get('/api/public/tables/mesa-siete');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ number: 7 });
  });

  it('genera un código aleatorio si no se indica', async () => {
    const table = await createTable();

    expect(table.code).toMatch(/^[\w-]{12}$/);
  });

  it('responde 404 si la mesa no existe o está inactiva', async () => {
    await createTable({ number: 3, code: 'mesa-tres', active: false });

    for (const code of ['mesa-tres', 'no-existe']) {
      const res = await request(app).get(`/api/public/tables/${code}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('TABLE_NOT_FOUND');
    }
  });

  it('responde 400 si el código tiene un formato inválido', async () => {
    const res = await request(app).get('/api/public/tables/a%24b');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
