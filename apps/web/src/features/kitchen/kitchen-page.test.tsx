import type { OrderDto } from '@comanda/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { FakeEventSource, installFakeEventSource } from '../../test/fake-event-source';
import { orderFixture, ORDER_ID } from '../../test/order-fixture';
import { mockApi, renderRoute, type MockHandler } from '../../test/render';
import { elapsedMinutes, mergeOrder } from './kitchen-orders';

beforeEach(() => installFakeEventSource());

const now = () => new Date().toISOString();
const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();

/** API simulada con estado: la lista que devuelve es la que el test tenga en `server.orders`. */
function setup(orders: OrderDto[], patch?: MockHandler) {
  const server = { orders, authenticated: true };
  const unauthenticated = {
    status: 401,
    body: { error: { code: 'UNAUTHENTICATED', message: '' } },
  };
  mockApi({
    '/api/auth/me': { user: { id: 'u1', email: 'cocina@test.local', role: 'kitchen' } },
    '/api/staff/orders/active': () =>
      server.authenticated
        ? { body: { orders: server.orders, lateAfterMinutes: 10 } }
        : unauthenticated,
    [`PATCH /api/staff/orders/${ORDER_ID}/status`]:
      patch ??
      ((init: RequestInit | undefined) => {
        const { status } = JSON.parse(init!.body as string) as Pick<OrderDto, 'status'>;
        const updated = { ...server.orders[0]!, status, updatedAt: now() };
        server.orders = mergeOrder(server.orders, updated);
        return { body: updated };
      }),
  });
  renderRoute('/kitchen');
  return server;
}

const column = (name: string) => screen.findByRole('region', { name });

describe('pantalla de cocina', () => {
  it('muestra el ticket con mesa, cantidades y opciones agrupadas', async () => {
    setup([orderFixture({ createdAt: now() })]);

    const ticket = within(await column('Nuevos')).getByRole('article', { name: 'Pedido 042' });

    expect(within(ticket).getByText('Mesa 4')).toBeInTheDocument();
    expect(within(ticket).getByText('2×')).toBeInTheDocument();
    expect(within(ticket).getByText('Carne:')).toBeInTheDocument();
    expect(within(ticket).getByText('Ternera')).toBeInTheDocument();
  });

  it('avanza el pedido de columna con un toque', async () => {
    setup([orderFixture()]);

    await userEvent.click(await screen.findByRole('button', { name: 'Preparar: pedido 042' }));

    const preparing = await column('Preparando');
    expect(await within(preparing).findByRole('article')).toBeInTheDocument();
    expect(within(await column('Nuevos')).queryByRole('article')).not.toBeInTheDocument();
  });

  it('un pedido nuevo aparece solo', async () => {
    const server = setup([]);
    await column('Nuevos');

    const order = orderFixture({ number: 7 });
    server.orders = [order];
    act(() => FakeEventSource.broadcast('order.created', { type: 'order.created', order }));

    expect(await screen.findByRole('article', { name: 'Pedido 007' })).toBeInTheDocument();
  });

  it('al reconectarse recupera los pedidos que llegaron durante el corte', async () => {
    const server = setup([]);
    await column('Nuevos');

    act(() => FakeEventSource.broadcast('error', null));
    expect(screen.getByRole('status')).toHaveTextContent('Reconectando…');
    server.orders = [orderFixture()];
    act(() => FakeEventSource.broadcast('open', null));

    expect(await screen.findByRole('article', { name: 'Pedido 042' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('En vivo');
  });

  it('marca como demorados los pedidos que pasaron el límite', async () => {
    setup([
      orderFixture({ createdAt: minutesAgo(12) }),
      orderFixture({ id: 'b'.repeat(24), number: 43, createdAt: minutesAgo(3) }),
    ]);

    expect(await screen.findByRole('article', { name: 'Pedido 042' })).toHaveTextContent(
      'Demorado',
    );
    expect(screen.getByRole('article', { name: 'Pedido 043' })).not.toHaveTextContent('Demorado');
  });

  it('cancelar pide confirmación', async () => {
    setup([orderFixture()]);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar el pedido 042' }));
    const dialog = screen.getByRole('dialog', { name: '¿Cancelar el pedido 042?' });
    expect(screen.getByRole('article')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, cancelar' }));

    await waitFor(() => expect(screen.queryByRole('article')).not.toBeInTheDocument());
  });

  it('avisa si otra persona ya había movido el pedido', async () => {
    setup([orderFixture()], () => ({
      status: 409,
      body: { error: { code: 'ORDER_CHANGED', message: 'x' } },
    }));

    await userEvent.click(await screen.findByRole('button', { name: 'Preparar: pedido 042' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese pedido cambió mientras tanto');
  });

  it('si la sesión vence, lleva al login', async () => {
    const server = setup([]);
    await column('Nuevos');

    server.authenticated = false;
    act(() =>
      FakeEventSource.broadcast('order.created', { type: 'order.created', order: orderFixture() }),
    );

    expect(await screen.findByRole('heading', { name: 'Acceso del personal' })).toBeInTheDocument();
  });
});

describe('mergeOrder', () => {
  it('saca los pedidos terminados e ignora los datos viejos', () => {
    const current = orderFixture({ status: 'preparing', updatedAt: '2026-12-10T12:05:00.000Z' });

    expect(mergeOrder([current], orderFixture())).toEqual([current]);
    expect(
      mergeOrder([current], {
        ...current,
        status: 'completed',
        updatedAt: '2026-12-10T12:06:00.000Z',
      }),
    ).toEqual([]);
  });
});

describe('elapsedMinutes', () => {
  it('cuenta minutos enteros y nunca es negativo', () => {
    const createdAt = '2026-12-10T12:00:00.000Z';
    expect(elapsedMinutes(createdAt, Date.parse(createdAt) + 119_000)).toBe(1);
    expect(elapsedMinutes(createdAt, Date.parse(createdAt) - 5_000)).toBe(0);
  });
});
