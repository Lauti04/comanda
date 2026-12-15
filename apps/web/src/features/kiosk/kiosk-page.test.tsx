import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IDS, menuFixture } from '../../test/menu-fixture';
import { orderFixture } from '../../test/order-fixture';
import { demoSettings, mockApi, renderRoute } from '../../test/render';
import { useCartStore } from '../cart/cart-store';

const kebabLine = {
  productId: IDS.kebab,
  quantity: 1,
  selections: [{ groupId: IDS.meatGroup, optionIds: [IDS.beef] }],
};

function setup(settings: Partial<typeof demoSettings> = {}) {
  const fetchMock = mockApi({
    '/api/public/settings': { ...demoSettings, ...settings },
    '/api/public/menu': menuFixture,
    'POST /api/orders': () => ({
      status: 201,
      body: {
        order: orderFixture({ channel: 'kiosk', serviceType: 'takeaway', tableNumber: undefined }),
        trackingToken: 'token',
      },
    }),
  });
  renderRoute('/kiosk');
  return fetchMock;
}

const startButton = () => screen.findByRole('button', { name: /Tocá para empezar/ });

describe('tótem', () => {
  it('recorrido completo: para llevar, pedido y número de retiro', async () => {
    const fetchMock = setup();

    await userEvent.click(await startButton());
    await userEvent.click(screen.getByRole('button', { name: 'Para llevar' }));
    await screen.findByRole('button', { name: 'Empezar de nuevo' });
    act(() => useCartStore.getState().add(kebabLine));
    await userEvent.click(await screen.findByRole('button', { name: /Ver pedido/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Revisar y enviar' }));
    const dialog = screen.getByRole('dialog', { name: 'Confirmá tu pedido' });
    expect(within(dialog).getByText('Para llevar')).toBeInTheDocument();
    expect(within(dialog).getByText('Pagás en caja con tu número.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /Enviar pedido/ }));

    expect(await screen.findByText('042')).toBeInTheDocument();
    expect(screen.getByTitle('Escaneá el código y dejanos tu reseña.')).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'POST')!;
    expect(JSON.parse(init!.body as string)).toEqual({
      channel: 'kiosk',
      serviceType: 'takeaway',
      items: [kebabLine],
    });
    // Es un dispositivo compartido: no queda guardado ningún pedido.
    expect(localStorage.getItem('comanda.orders')).toBeNull();
  });

  it('si el local solo ofrece un servicio, no lo pregunta', async () => {
    setup({ serviceTypes: ['takeaway'] });

    await userEvent.click(await startButton());

    expect(await screen.findByRole('button', { name: 'Empezar de nuevo' })).toBeInTheDocument();
  });

  it('con el local cerrado no deja empezar', async () => {
    setup({ acceptingOrders: false });

    expect(await screen.findByText('Ahora no estamos tomando pedidos')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Tocá para empezar/ })).not.toBeInTheDocument();
  });
});

describe('inactividad del tótem (60 s, aviso a falta de 15)', () => {
  afterEach(() => vi.useRealTimers());

  async function openMenuWithCart() {
    setup();
    const start = await startButton();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    fireEvent.click(start);
    fireEvent.click(screen.getByRole('button', { name: 'Comer aquí' }));
    act(() => useCartStore.setState({ scope: 'kiosk', lines: [{ key: 'k', ...kebabLine }] }));
  }
  const advance = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000));
  const warning = () => screen.queryByRole('dialog', { name: '¿Seguís ahí?' });

  it('avisa y, si nadie responde, vacía el carrito y vuelve al inicio', async () => {
    await openMenuWithCart();

    advance(44);
    expect(warning()).not.toBeInTheDocument();
    advance(2);
    expect(warning()).toBeInTheDocument();
    advance(15);

    expect(await startButton()).toBeInTheDocument();
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it('"Sigo pidiendo" mantiene el carrito', async () => {
    await openMenuWithCart();

    advance(50);
    fireEvent.click(screen.getByRole('button', { name: 'Sigo pidiendo' }));
    advance(30);

    expect(warning()).not.toBeInTheDocument();
    expect(useCartStore.getState().lines).toHaveLength(1);
  });

  it('tocar la pantalla reinicia la cuenta', async () => {
    await openMenuWithCart();

    advance(40);
    fireEvent.pointerDown(document.body);
    advance(40);
    expect(warning()).not.toBeInTheDocument();

    advance(6);
    expect(warning()).toBeInTheDocument();
  });
});
