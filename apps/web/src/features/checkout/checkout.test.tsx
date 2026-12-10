import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { getTrackedOrder } from '../../lib/order-tracking';
import { IDS, menuFixture } from '../../test/menu-fixture';
import { orderFixture, ORDER_ID } from '../../test/order-fixture';
import { mockApi, renderRoute, type MockHandler } from '../../test/render';
import { useCartStore } from '../cart/cart-store';

function setup(postOrder: MockHandler) {
  const fetchMock = mockApi({
    '/api/public/menu': menuFixture,
    '/api/public/tables/mesa-cuatro': { number: 4 },
    'POST /api/orders': postOrder,
    [`/api/orders/${ORDER_ID}`]: orderFixture(),
  });
  // Un kebab de ternera en el carrito.
  useCartStore.setState({
    scope: 'table:mesa-cuatro',
    lines: [
      {
        key: 'k',
        productId: IDS.kebab,
        quantity: 2,
        selections: [{ groupId: IDS.meatGroup, optionIds: [IDS.beef] }],
      },
    ],
  });
  renderRoute('/t/mesa-cuatro');
  return fetchMock;
}

async function openCheckout() {
  await userEvent.click(await screen.findByRole('button', { name: /Ver pedido/ }));
  // jsdom no aplica CSS: el panel lateral de PC también existe, así que se busca dentro de la hoja.
  const cartSheet = screen.getByRole('dialog', { name: 'Tu pedido' });
  await userEvent.click(within(cartSheet).getByRole('button', { name: 'Revisar y enviar' }));
  return screen.getByRole('dialog', { name: 'Confirmá tu pedido' });
}

describe('enviar el pedido desde la mesa', () => {
  it('manda el pedido de la mesa y lleva al seguimiento', async () => {
    const fetchMock = setup(() => ({
      status: 201,
      body: { order: orderFixture(), trackingToken: 'token-secreto' },
    }));

    const dialog = await openCheckout();
    expect(within(dialog).getByText('Mesa 4')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /Enviar pedido/ }));

    // Llega al seguimiento con el número del pedido.
    expect(await screen.findByText('042')).toBeInTheDocument();
    expect(screen.getByText('Tu pedido llegó a cocina.')).toBeInTheDocument();

    const [, init] = fetchMock.mock.calls.find(
      ([url, i]) => url === '/api/orders' && i?.method === 'POST',
    )!;
    expect(JSON.parse(init!.body as string)).toEqual({
      channel: 'qr',
      serviceType: 'dine_in',
      tableCode: 'mesa-cuatro',
      items: [
        {
          productId: IDS.kebab,
          quantity: 2,
          selections: [{ groupId: IDS.meatGroup, optionIds: [IDS.beef] }],
        },
      ],
    });
    expect((init!.headers as Record<string, string>)['Idempotency-Key']).toMatch(/^[\w-]{36}$/);
    expect(useCartStore.getState().lines).toEqual([]);
    expect(getTrackedOrder(ORDER_ID)).toMatchObject({
      token: 'token-secreto',
      tableCode: 'mesa-cuatro',
    });
  });

  it('reintentar después de un error usa la misma clave (no duplica el pedido)', async () => {
    let calls = 0;
    const fetchMock = setup(() =>
      ++calls === 1
        ? { status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'x' } } }
        : { status: 201, body: { order: orderFixture(), trackingToken: 't' } },
    );

    const dialog = await openCheckout();
    await userEvent.click(within(dialog).getByRole('button', { name: /Enviar pedido/ }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'No pudimos enviar el pedido',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: /Enviar pedido/ }));
    await screen.findByText('042');

    const keys = fetchMock.mock.calls
      .filter(([url, i]) => url === '/api/orders' && i?.method === 'POST')
      .map(([, i]) => (i!.headers as Record<string, string>)['Idempotency-Key']);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it('explica el problema si algo del pedido ya no está disponible', async () => {
    setup(() => ({
      status: 422,
      body: { error: { code: 'INVALID_ITEM', message: 'x', details: { itemIndex: 0 } } },
    }));

    const dialog = await openCheckout();
    await userEvent.click(within(dialog).getByRole('button', { name: /Enviar pedido/ }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Algo de tu pedido ya no está disponible',
    );
    // El carrito no se pierde.
    expect(useCartStore.getState().lines).toHaveLength(1);
  });
});
