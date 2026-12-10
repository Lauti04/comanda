import { act, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { saveTrackedOrder } from '../../lib/order-tracking';
import { FakeEventSource, installFakeEventSource } from '../../test/fake-event-source';
import { orderFixture, ORDER_ID } from '../../test/order-fixture';
import { mockApi, renderRoute, type MockHandler } from '../../test/render';

beforeEach(() => installFakeEventSource());

describe('seguimiento del pedido', () => {
  it('muestra número, estado y detalle', async () => {
    saveTrackedOrder({ id: ORDER_ID, token: 'tok', tableCode: 'mesa-cuatro' });
    mockApi({ [`/api/orders/${ORDER_ID}`]: orderFixture() });
    renderRoute(`/order/${ORDER_ID}`);

    expect(await screen.findByText('042')).toBeInTheDocument();
    expect(screen.getByText('Mesa 4')).toBeInTheDocument();
    expect(screen.getByText('Tu pedido llegó a cocina.')).toBeInTheDocument();
    expect(screen.getByText('Ternera')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedir algo más' })).toHaveAttribute(
      'href',
      '/t/mesa-cuatro',
    );
  });

  it('manda el token de seguimiento en una cabecera, no en la URL', async () => {
    saveTrackedOrder({ id: ORDER_ID, token: 'tok' });
    const fetchMock = mockApi({ [`/api/orders/${ORDER_ID}`]: orderFixture() });
    renderRoute(`/order/${ORDER_ID}`);
    await screen.findByText('042');

    const [url, init] = fetchMock.mock.calls.find(([u]) => String(u).startsWith('/api/orders/'))!;
    expect(url).not.toContain('tok');
    expect((init!.headers as Record<string, string>)['X-Order-Token']).toBe('tok');
  });

  it('se actualiza en vivo cuando la cocina cambia el estado', async () => {
    saveTrackedOrder({ id: ORDER_ID, token: 'tok' });
    let status = 'received';
    const handler: MockHandler = () => ({ body: orderFixture({ status: status as 'ready' }) });
    mockApi({ [`/api/orders/${ORDER_ID}`]: handler });
    renderRoute(`/order/${ORDER_ID}`);
    await screen.findByText('Tu pedido llegó a cocina.');

    status = 'ready';
    act(() => FakeEventSource.broadcast('order.updated', { id: ORDER_ID, status: 'ready' }));

    expect(await screen.findByText('¡Listo! Te lo llevamos a la mesa.')).toBeInTheDocument();
    expect(document.title).toBe('✅ #042 listo');
    expect(screen.getByRole('link', { name: /reseña/ })).toBeInTheDocument();
  });

  it('ignora los eventos de otros pedidos', async () => {
    saveTrackedOrder({ id: ORDER_ID, token: 'tok' });
    let calls = 0;
    mockApi({ [`/api/orders/${ORDER_ID}`]: () => ({ body: orderFixture({ number: ++calls }) }) });
    renderRoute(`/order/${ORDER_ID}`);
    await screen.findByText('001');

    act(() => FakeEventSource.broadcast('order.updated', { id: 'b'.repeat(24), status: 'ready' }));

    expect(calls).toBe(1);
  });

  it('avisa si el pedido no se hizo desde este dispositivo', async () => {
    mockApi();
    renderRoute(`/order/${ORDER_ID}`);

    expect(
      await screen.findByRole('heading', { name: 'No encontramos este pedido' }),
    ).toBeInTheDocument();
  });
});
