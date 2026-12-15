import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useCartStore } from '../cart/cart-store';
import { menuFixture } from '../../test/menu-fixture';
import { demoSettings, mockApi, renderRoute } from '../../test/render';

const api = (extra: Record<string, unknown> = {}) =>
  mockApi({
    '/api/public/menu': menuFixture,
    '/api/public/tables/mesa-cuatro': { number: 4 },
    ...extra,
  });

/** Intl usa espacios no separables antes del €: se normalizan para comparar. */
const text = (el: HTMLElement) => el.textContent?.replace(/\s/g, ' ');

async function openProduct(name: string) {
  await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^${name}\\b`) }));
  return screen.getByRole('dialog');
}

describe('carta de la mesa', () => {
  it('muestra el número de mesa y la carta por categorías', async () => {
    api();
    renderRoute('/t/mesa-cuatro');

    expect(await screen.findByText('Mesa 4')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Kebabs/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Postres/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Pizza vegetal.*Agotado/ })).toBeDisabled();
  });

  it('avisa si el QR es de una mesa que no existe', async () => {
    api();
    renderRoute('/t/mesa-fantasma');

    expect(await screen.findByRole('heading', { name: 'Esta mesa no existe' })).toBeInTheDocument();
  });

  it('agrega un producto con opciones y actualiza el precio en vivo', async () => {
    api();
    renderRoute('/t/mesa-cuatro');

    const dialog = await openProduct('Kebab');
    // La carne es obligatoria de 1: viene preseleccionada la primera opción.
    expect(within(dialog).getByRole('radio', { name: /Pollo/ })).toBeChecked();
    expect(text(within(dialog).getByRole('button', { name: /Agregar/ }))).toBe('Agregar · 6,50 €');

    await userEvent.click(within(dialog).getByRole('radio', { name: /Ternera/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uno más' }));
    expect(text(within(dialog).getByRole('button', { name: /Agregar/ }))).toBe('Agregar · 14,00 €');

    await userEvent.click(within(dialog).getByRole('button', { name: /Agregar/ }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Kebab agregado al pedido')).toBeInTheDocument();
    expect(text(screen.getByRole('button', { name: /Ver pedido/ }))).toContain('14,00 €');
    expect(useCartStore.getState().lines).toEqual([
      expect.objectContaining({
        quantity: 2,
        selections: [expect.objectContaining({ optionIds: [expect.any(String)] })],
      }),
    ]);
  });

  it('pide elegir en los grupos obligatorios y respeta el máximo', async () => {
    api();
    renderRoute('/t/mesa-cuatro');

    const dialog = await openProduct('Helado');
    const add = within(dialog).getByRole('button', { name: /Agregar/ });
    expect(add).toBeDisabled();
    expect(within(dialog).getByText('Elegí una opción en «Sabor»')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Vainilla/ }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Chocolate/ }));

    expect(add).toBeEnabled();
    // Máximo 2 sabores: el tercero se bloquea.
    expect(within(dialog).getByRole('checkbox', { name: /Fresa/ })).toBeDisabled();
  });

  it('permite cambiar cantidades y vaciar el carrito', async () => {
    api();
    renderRoute('/t/mesa-cuatro');
    await userEvent.click(
      within(await openProduct('Kebab')).getByRole('button', { name: /Agregar/ }),
    );

    await userEvent.click(screen.getByRole('button', { name: /Ver pedido/ }));
    const sheet = screen.getByRole('dialog');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Uno más' }));
    expect(useCartStore.getState().lines[0]?.quantity).toBe(2);

    await userEvent.click(within(sheet).getByRole('button', { name: 'Quitar Kebab' }));
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it('no deja agregar si el local no acepta pedidos', async () => {
    api({ '/api/public/settings': { ...demoSettings, acceptingOrders: false } });
    renderRoute('/t/mesa-cuatro');

    expect(
      await screen.findByText('El local no está aceptando pedidos en este momento.'),
    ).toBeInTheDocument();
    const dialog = await openProduct('Kebab');
    expect(within(dialog).getByRole('button', { name: /Agregar/ })).toBeDisabled();
  });

  it('muestra la carta en inglés', async () => {
    api();
    renderRoute('/t/mesa-cuatro', { locale: 'en' });

    expect(await screen.findByText('Table 4')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Desserts/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Ice cream/ })).toBeInTheDocument();
  });
});
