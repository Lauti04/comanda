import { productInputSchema, priceOrderItem, type MenuResponse } from '@comanda/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { Category, User } from '../models/index.js';
import { getActiveOrders, getBoard } from '../services/orders.js';
import { DEMO_CATEGORIES } from '../seed/demo-data.js';
import { seedDemoData, seedIfEmpty } from '../seed/seed.js';

const app = createApp();

describe('seed de la demo', () => {
  it('carga categorías, productos, mesas y configuración', async () => {
    const counts = await seedDemoData();

    expect(counts).toEqual({ categories: 6, products: 23, tables: 12, users: 2, orders: 8 });

    const settings = await request(app).get('/api/public/settings');
    expect(settings.body.venueName).toBe('Comanda Burger & Kebab');

    const table = await request(app).get('/api/public/tables/demo-mesa-05');
    expect(table.body).toEqual({ number: 5 });
  });

  it('se puede repetir sin duplicar datos', async () => {
    await seedDemoData();
    const counts = await seedDemoData();

    expect(await Category.countDocuments()).toBe(counts.categories);
  });

  it('seedIfEmpty no pisa una carta existente', async () => {
    await Category.create({ name: { es: 'Mía' } });

    expect(await seedIfEmpty()).toBe(false);
    expect(await Category.countDocuments()).toBe(1);
  });

  it('cada producto de la demo cumple las reglas de validación compartidas', () => {
    for (const category of DEMO_CATEGORIES) {
      for (const { image: _image, ...product } of category.products) {
        const result = productInputSchema.safeParse({
          ...product,
          categoryId: '0'.repeat(24),
          imageUrl: '/images/menu/x.svg',
        });
        expect(result.error?.issues ?? [], product.name.es).toEqual([]);
      }
    }
  });

  it('cada producto disponible de la demo se puede pedir con las opciones mínimas', async () => {
    await seedDemoData();
    const menu = (await request(app).get('/api/public/menu')).body as MenuResponse;

    for (const product of menu.categories.flatMap((c) => c.products)) {
      if (!product.available) continue;
      // Elige las primeras opciones de cada grupo obligatorio.
      const selections = product.optionGroups
        .filter((g) => g.minSelect > 0)
        .map((g) => ({
          groupId: g.id,
          optionIds: g.options.slice(0, g.minSelect).map((o) => o.id),
        }));

      const result = priceOrderItem(product, { quantity: 1, selections });
      expect(result.ok, product.name.es).toBe(true);
    }
  });
});

describe('usuarios de la demo', () => {
  it('crea admin y cocina con contraseña hasheada', async () => {
    await seedDemoData();

    const users = await User.find().select('+passwordHash').lean();
    expect(users.map((u) => u.role).sort()).toEqual(['admin', 'kitchen']);
    expect(users.every((u) => u.passwordHash.startsWith('$2'))).toBe(true);
  });
});

describe('pedidos de la demo', () => {
  it('la cocina y la pantalla de retiro arrancan con pedidos en curso', async () => {
    await seedDemoData();

    const active = await getActiveOrders();
    expect(active.map((o) => o.status)).toEqual(['ready', 'preparing', 'preparing', 'received']);
    expect(active.every((o) => o.totalCents > 0)).toBe(true);
    expect(await getBoard()).toEqual({ preparing: [6, 7, 8], ready: [5] });
  });
});
