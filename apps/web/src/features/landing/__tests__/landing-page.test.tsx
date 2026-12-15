import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockApi, renderRoute } from '../../../test/render';

describe('portada de la demo', () => {
  it('muestra el local y enlaza a cada pantalla', async () => {
    mockApi();
    renderRoute('/');

    expect(
      await screen.findByRole('heading', { name: 'Autopedido para cualquier restaurante' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Comanda Burger & Kebab')).toBeInTheDocument();

    const list = screen.getByRole('list');
    const hrefs = within(list)
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/t/demo-mesa-01', '/kiosk', '/kitchen', '/board', '/admin']);
  });

  it('cambia de idioma y recuerda la elección', async () => {
    mockApi();
    renderRoute('/');

    await userEvent.click(await screen.findByRole('button', { name: 'English' }));

    expect(
      screen.getByRole('heading', { name: 'Self-ordering for any restaurant' }),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem('comanda.locale')).toBe('en');
  });

  it('aplica el color del local', async () => {
    mockApi();
    renderRoute('/');
    await screen.findByText('Comanda Burger & Kebab');

    expect(document.documentElement.style.getPropertyValue('--color-brand')).toBe('#c2410c');
    expect(document.title).toBe('Comanda Burger & Kebab');
  });

  it('muestra un error con reintento si la API no responde', async () => {
    const fetchMock = mockApi();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    renderRoute('/');

    expect(await screen.findByRole('alert')).toHaveTextContent('No hay conexión con el servidor');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

describe('rutas', () => {
  it('muestra la página 404 en rutas desconocidas', async () => {
    mockApi();
    renderRoute('/no-existe');

    expect(
      await screen.findByRole('heading', { name: 'Página no encontrada' }),
    ).toBeInTheDocument();
  });

  it('las pantallas pendientes muestran "en construcción"', async () => {
    mockApi();
    renderRoute('/board');

    expect(await screen.findByRole('heading', { name: 'Pantalla de retiro' })).toBeInTheDocument();
    expect(screen.getByText('Esta pantalla está en construcción.')).toBeInTheDocument();
  });
});
