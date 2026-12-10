import type { ActiveOrdersResponse, OrderDto } from '@comanda/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createCategory, createProduct, loginAs } from './factories.js';

const app = createApp({ maxOrdersPerMinute: 1000 });

let productId: string;
beforeEach(async () => {
  const category = await createCategory();
  productId = String((await createProduct(category._id))._id);
});

async function placeOrder(): Promise<OrderDto> {
  const res = await request(app)
    .post('/api/orders')
    .send({ channel: 'kiosk', serviceType: 'takeaway', items: [{ productId, quantity: 1 }] });
  return res.body.order as OrderDto;
}

describe('rutas del personal', () => {
  it('exigen sesión', async () => {
    const res = await request(app).get('/api/staff/orders/active');

    expect(res.status).toBe(401);
  });

  it('la cocina ve los pedidos en curso, del más antiguo al más nuevo', async () => {
    const cookie = await loginAs(app, 'kitchen');
    const first = await placeOrder();
    const second = await placeOrder();
    const done = await placeOrder();
    for (const status of ['preparing', 'ready', 'completed']) {
      await request(app)
        .patch(`/api/staff/orders/${done.id}/status`)
        .set('Cookie', cookie)
        .send({ status });
    }

    const res = await request(app).get('/api/staff/orders/active').set('Cookie', cookie);
    const body = res.body as ActiveOrdersResponse;

    expect(res.status).toBe(200);
    expect(body.orders.map((o) => o.id)).toEqual([first.id, second.id]);
    expect(body.lateAfterMinutes).toBe(10);
  });

  it('la cocina cambia el estado siguiendo el flujo permitido', async () => {
    const cookie = await loginAs(app, 'kitchen');
    const order = await placeOrder();

    const ok = await request(app)
      .patch(`/api/staff/orders/${order.id}/status`)
      .set('Cookie', cookie)
      .send({ status: 'preparing' });
    const jump = await request(app)
      .patch(`/api/staff/orders/${order.id}/status`)
      .set('Cookie', cookie)
      .send({ status: 'completed' });

    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe('preparing');
    expect(jump.status).toBe(409);
    expect(jump.body.error.code).toBe('INVALID_TRANSITION');
  });

  it('valida el estado y el id', async () => {
    const cookie = await loginAs(app, 'admin');
    const order = await placeOrder();

    const badStatus = await request(app)
      .patch(`/api/staff/orders/${order.id}/status`)
      .set('Cookie', cookie)
      .send({ status: 'volando' });
    const badId = await request(app)
      .patch('/api/staff/orders/123/status')
      .set('Cookie', cookie)
      .send({ status: 'preparing' });

    expect(badStatus.status).toBe(400);
    expect(badId.status).toBe(400);
  });
});
