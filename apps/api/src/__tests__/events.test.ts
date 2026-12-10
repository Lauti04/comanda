import type { AddressInfo } from 'node:net';
import type { PublicOrderEvent } from '@comanda/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { orderEvents } from '../services/events.js';
import { createCategory, createProduct, loginAs } from './factories.js';

/** Abre un servidor real en un puerto libre: SSE necesita una conexión HTTP de verdad. */
async function startServer() {
  const server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

/** Lee el stream hasta encontrar un evento con ese nombre. */
async function readEvent(body: ReadableStream<Uint8Array>, name: string) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) throw new Error('El stream terminó sin el evento');
    buffer += decoder.decode(value, { stream: true });
    const match = buffer.match(new RegExp(`event: ${name}\\ndata: (.+)\\n\\n`));
    if (match) {
      reader.releaseLock();
      return JSON.parse(match[1]!) as unknown;
    }
  }
}

let cleanup: (() => void)[] = [];
afterEach(() => {
  cleanup.forEach((fn) => fn());
  cleanup = [];
});

describe('GET /api/events/public', () => {
  it('avisa en vivo cuando se crea un pedido, sin mandar su contenido', async () => {
    const category = await createCategory();
    const product = await createProduct(category._id);
    const { server, baseUrl } = await startServer();
    const controller = new AbortController();
    cleanup.push(() => {
      controller.abort();
      server.closeAllConnections();
      server.close();
    });

    const stream = await fetch(`${baseUrl}/api/events/public`, { signal: controller.signal });
    expect(stream.headers.get('content-type')).toContain('text/event-stream');

    const eventPromise = readEvent(stream.body!, 'order.created');
    await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'kiosk',
        serviceType: 'takeaway',
        items: [{ productId: String(product._id), quantity: 1 }],
      }),
    });

    const event = (await eventPromise) as PublicOrderEvent;
    expect(event).toEqual({
      type: 'order.created',
      id: expect.any(String),
      number: 1,
      status: 'received',
    });
  });

  it('deja de escuchar cuando el cliente se desconecta', async () => {
    const { server, baseUrl } = await startServer();
    cleanup.push(() => server.close());
    const before = orderEvents.listenerCount();

    const controller = new AbortController();
    const res = await fetch(`${baseUrl}/api/events/public`, { signal: controller.signal });
    await res.body!.getReader().read(); // espera el primer mensaje
    expect(orderEvents.listenerCount()).toBe(before + 1);

    controller.abort();
    await expect.poll(() => orderEvents.listenerCount()).toBe(before);
  });
});

describe('GET /api/events/staff', () => {
  it('exige sesión', async () => {
    const { server, baseUrl } = await startServer();
    cleanup.push(() => server.close());

    const res = await fetch(`${baseUrl}/api/events/staff`);

    expect(res.status).toBe(401);
  });

  it('manda el pedido completo al personal', async () => {
    const category = await createCategory();
    const product = await createProduct(category._id);
    const app = createApp();
    const cookie = await loginAs(app, 'kitchen');
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const controller = new AbortController();
    cleanup.push(() => {
      controller.abort();
      server.closeAllConnections();
      server.close();
    });

    const stream = await fetch(`${baseUrl}/api/events/staff`, {
      headers: { Cookie: cookie },
      signal: controller.signal,
    });
    const eventPromise = readEvent(stream.body!, 'order.created');
    await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'kiosk',
        serviceType: 'takeaway',
        items: [{ productId: String(product._id), quantity: 2 }],
      }),
    });

    const event = (await eventPromise) as { order: { items: { quantity: number }[] } };
    expect(event.order.items[0]!.quantity).toBe(2);
  });
});
