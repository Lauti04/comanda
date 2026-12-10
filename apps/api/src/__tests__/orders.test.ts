import type { CreateOrderResponse, OrderDto } from '@comanda/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { Category, Order, Product, Settings } from '../models/index.js';
import { businessDate } from '../services/business-date.js';
import { getBoard, updateOrderStatus } from '../services/orders.js';
import { createCategory, createProduct, createTable } from './factories.js';

// Límite alto: este archivo crea muchos pedidos. El límite real se prueba en su propio test.
const app = createApp({ maxOrdersPerMinute: 1000 });

/** Carta mínima: un kebab con carne obligatoria y extras con precio. */
async function setupMenu() {
  const category = await createCategory();
  const kebab = await createProduct(category._id, {
    priceCents: 650,
    optionGroups: [
      {
        name: { es: 'Carne' },
        minSelect: 1,
        maxSelect: 1,
        options: [{ name: { es: 'Pollo' } }, { name: { es: 'Ternera' }, priceDeltaCents: 50 }],
      },
      {
        name: { es: 'Extras' },
        minSelect: 0,
        maxSelect: 2,
        options: [{ name: { es: 'Queso' }, priceDeltaCents: 80 }],
      },
    ],
  });
  const [meat, extras] = kebab.optionGroups;
  await createTable({ number: 4, code: 'mesa-cuatro' });

  const ids = {
    kebab: String(kebab._id),
    meat: String(meat!._id),
    chicken: String(meat!.options[0]!._id),
    beef: String(meat!.options[1]!._id),
    extras: String(extras!._id),
    cheese: String(extras!.options[0]!._id),
  };
  const item = (overrides: Record<string, unknown> = {}) => ({
    productId: ids.kebab,
    quantity: 1,
    selections: [{ groupId: ids.meat, optionIds: [ids.chicken] }],
    ...overrides,
  });
  return { category, kebab, ids, item };
}

let menu: Awaited<ReturnType<typeof setupMenu>>;
beforeEach(async () => {
  menu = await setupMenu();
});

const kioskOrder = (items: unknown[]) => ({ channel: 'kiosk', serviceType: 'takeaway', items });

const postOrder = (body: object) => request(app).post('/api/orders').send(body);

async function placeOrder(body: object = kioskOrder([menu.item()])) {
  const res = await postOrder(body);
  expect(res.status).toBe(201);
  return res.body as CreateOrderResponse;
}

describe('POST /api/orders', () => {
  it('crea el pedido con el precio calculado por el servidor', async () => {
    const { ids, item } = menu;
    const res = await postOrder(
      kioskOrder([
        item({
          quantity: 2,
          selections: [
            { groupId: ids.meat, optionIds: [ids.beef] },
            { groupId: ids.extras, optionIds: [ids.cheese] },
          ],
        }),
        item(),
      ]),
    );

    expect(res.status).toBe(201);
    const { order, trackingToken } = res.body as CreateOrderResponse;
    expect(trackingToken).toMatch(/^[\w-]{22}$/);
    expect(order).toMatchObject({
      number: 1,
      channel: 'kiosk',
      serviceType: 'takeaway',
      status: 'received',
      // (650 + 50 + 80) × 2 + 650
      totalCents: 2210,
      items: [
        {
          name: { es: 'Kebab', en: 'Kebab' },
          quantity: 2,
          unitPriceCents: 780,
          lineTotalCents: 1560,
          selections: [
            { groupName: { es: 'Carne' }, optionName: { es: 'Ternera' }, priceDeltaCents: 50 },
            { groupName: { es: 'Extras' }, optionName: { es: 'Queso' }, priceDeltaCents: 80 },
          ],
        },
        { unitPriceCents: 650, lineTotalCents: 650 },
      ],
      statusHistory: [{ status: 'received' }],
    });
    expect(order).not.toHaveProperty('trackingToken');
  });

  it('ignora cualquier precio que mande el cliente', async () => {
    const { order } = await placeOrder({
      ...kioskOrder([{ ...menu.item(), unitPriceCents: 1 }]),
      totalCents: 1,
    });

    expect(order.totalCents).toBe(650);
  });

  it('numera los pedidos del día de forma correlativa', async () => {
    const numbers = [];
    for (let i = 0; i < 3; i++) numbers.push((await placeOrder()).order.number);

    expect(numbers).toEqual([1, 2, 3]);
  });

  it('no repite números aunque lleguen muchos pedidos a la vez', async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => placeOrder()));
    const numbers = results.map((r) => r.order.number).sort((a, b) => a - b);

    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('asocia la mesa en los pedidos por QR', async () => {
    const { order } = await placeOrder({
      channel: 'qr',
      serviceType: 'dine_in',
      tableCode: 'mesa-cuatro',
      items: [menu.item()],
    });

    expect(order).toMatchObject({ channel: 'qr', tableNumber: 4 });
  });

  it('responde 404 si la mesa del QR no existe', async () => {
    const res = await postOrder({
      channel: 'qr',
      serviceType: 'dine_in',
      tableCode: 'mesa-fantasma',
      items: [menu.item()],
    });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TABLE_NOT_FOUND');
  });

  it('responde 400 con el detalle si el body no cumple el schema', async () => {
    const res = await postOrder(kioskOrder([]));

    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ path: 'items' }],
    });
  });

  describe('responde 422 si un producto no se puede pedir', () => {
    const expectInvalid = async (body: object, reason: string) => {
      const res = await postOrder(body);
      expect(res.status).toBe(422);
      expect(res.body.error).toMatchObject({
        code: 'INVALID_ITEM',
        details: { itemIndex: 0, reason },
      });
      expect(await Order.countDocuments()).toBe(0);
    };

    it('porque no existe', async () => {
      await expectInvalid(
        kioskOrder([menu.item({ productId: 'f'.repeat(24) })]),
        'PRODUCT_NOT_FOUND',
      );
    });

    it('porque su categoría está desactivada', async () => {
      await Category.updateOne({ _id: menu.category._id }, { active: false });
      await expectInvalid(kioskOrder([menu.item()]), 'PRODUCT_NOT_FOUND');
    });

    it('porque está agotado', async () => {
      await Product.updateOne({ _id: menu.kebab._id }, { available: false });
      await expectInvalid(kioskOrder([menu.item()]), 'PRODUCT_UNAVAILABLE');
    });

    it('porque falta una opción obligatoria', async () => {
      await expectInvalid(kioskOrder([menu.item({ selections: [] })]), 'TOO_FEW_OPTIONS');
    });
  });

  it('responde 409 si el local no acepta pedidos', async () => {
    await request(app).get('/api/public/settings'); // crea la configuración por defecto
    await Settings.updateOne({}, { acceptingOrders: false });

    const res = await postOrder(kioskOrder([menu.item()]));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ORDERS_CLOSED');
  });

  it('responde 400 si el tipo de servicio está desactivado', async () => {
    await request(app).get('/api/public/settings');
    await Settings.updateOne({}, { serviceTypes: ['dine_in'] });

    const res = await postOrder(kioskOrder([menu.item()]));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('SERVICE_TYPE_DISABLED');
  });

  it('limita la cantidad de pedidos por minuto', async () => {
    const limitedApp = createApp({ maxOrdersPerMinute: 2 });
    const send = () =>
      request(limitedApp)
        .post('/api/orders')
        .send(kioskOrder([menu.item()]));

    expect((await send()).status).toBe(201);
    expect((await send()).status).toBe(201);
    const third = await send();
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe('TOO_MANY_REQUESTS');
  });
});

describe('GET /api/orders/:id', () => {
  const track = (id: string, token?: string) => {
    const req = request(app).get(`/api/orders/${id}`);
    return token ? req.set('X-Order-Token', token) : req;
  };

  it('devuelve el pedido con el token correcto', async () => {
    const { order, trackingToken } = await placeOrder();

    const res = await track(order.id, trackingToken);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: order.id, number: 1, status: 'received' });
    expect(res.body).not.toHaveProperty('trackingToken');
  });

  it('responde 404 sin token o con un token incorrecto', async () => {
    const { order, trackingToken } = await placeOrder();

    for (const token of [undefined, 'otro-token', `${trackingToken}x`]) {
      const res = await track(order.id, token);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('ORDER_NOT_FOUND');
    }
  });

  it('mantiene el precio original aunque después cambie la carta', async () => {
    const { order, trackingToken } = await placeOrder();
    await Product.updateOne({ _id: menu.kebab._id }, { priceCents: 9999, name: { es: 'Otro' } });

    const res = await track(order.id, trackingToken);

    expect(res.body.totalCents).toBe(650);
    expect(res.body.items[0].name.es).toBe('Kebab');
  });
});

describe('updateOrderStatus', () => {
  it('avanza por el camino normal y guarda el historial', async () => {
    const { order } = await placeOrder();

    await updateOrderStatus(order.id, 'preparing');
    await updateOrderStatus(order.id, 'ready');
    const done = await updateOrderStatus(order.id, 'completed');

    expect(done.status).toBe('completed');
    expect(done.statusHistory.map((h) => h.status)).toEqual([
      'received',
      'preparing',
      'ready',
      'completed',
    ]);
  });

  it('rechaza transiciones no permitidas', async () => {
    const { order } = await placeOrder();

    await expect(updateOrderStatus(order.id, 'completed')).rejects.toMatchObject({
      status: 409,
      code: 'INVALID_TRANSITION',
    });
  });

  it('si dos personas cambian el mismo pedido a la vez, solo gana una', async () => {
    const { order } = await placeOrder();

    const results = await Promise.allSettled([
      updateOrderStatus(order.id, 'preparing'),
      updateOrderStatus(order.id, 'cancelled'),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const final = (await Order.findById(order.id).lean())!;
    expect(final.statusHistory).toHaveLength(2);
  });
});

describe('GET /api/public/board', () => {
  it('muestra los números en preparación y listos, sin los terminados', async () => {
    const orders: OrderDto[] = [];
    for (let i = 0; i < 4; i++) orders.push((await placeOrder()).order);
    await updateOrderStatus(orders[1]!.id, 'preparing');
    await updateOrderStatus(orders[2]!.id, 'preparing');
    await updateOrderStatus(orders[2]!.id, 'ready');
    await updateOrderStatus(orders[3]!.id, 'cancelled');

    const res = await request(app).get('/api/public/board');

    expect(res.body).toEqual({ preparing: [1, 2], ready: [3] });
  });

  it('ignora pedidos activos de hace más de 12 horas', async () => {
    await placeOrder();
    const tomorrow = new Date(Date.now() + 13 * 60 * 60 * 1000);

    expect(await getBoard(tomorrow)).toEqual({ preparing: [], ready: [] });
  });
});

describe('businessDate', () => {
  it('usa el día de la zona horaria del local', () => {
    // 23:30 UTC del 10 de diciembre ya es 11 de diciembre en Madrid (UTC+1).
    const lateNight = new Date('2026-12-10T23:30:00Z');

    expect(businessDate('Europe/Madrid', lateNight)).toBe('2026-12-11');
    expect(businessDate('America/Argentina/Buenos_Aires', lateNight)).toBe('2026-12-10');
  });
});

describe('Idempotency-Key', () => {
  const send = (key: string) =>
    request(app)
      .post('/api/orders')
      .set('Idempotency-Key', key)
      .send(kioskOrder([menu.item()]));

  it('repetir el mismo envío devuelve el mismo pedido sin duplicarlo', async () => {
    const first = await send('intento-0001');
    const retry = await send('intento-0001');

    expect(first.status).toBe(201);
    expect(retry.status).toBe(200);
    expect(retry.body.order.id).toBe(first.body.order.id);
    expect(retry.body.trackingToken).toBe(first.body.trackingToken);
    expect(await Order.countDocuments()).toBe(1);
  });

  it('dos envíos simultáneos con la misma clave crean un solo pedido', async () => {
    const results = await Promise.all([send('intento-0002'), send('intento-0002')]);

    expect(new Set(results.map((r) => r.body.order.id)).size).toBe(1);
    expect(await Order.countDocuments()).toBe(1);
  });

  it('claves distintas crean pedidos distintos', async () => {
    await send('intento-0003');
    await send('intento-0004');

    expect(await Order.countDocuments()).toBe(2);
  });

  it('rechaza una clave con formato inválido', async () => {
    const res = await send('x');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_IDEMPOTENCY_KEY');
  });
});
