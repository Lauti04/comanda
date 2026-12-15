import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockApi, renderRoute, type MockHandler } from '../../test/render';

const unauthenticated: MockHandler = () => ({
  status: 401,
  body: { error: { code: 'UNAUTHENTICATED', message: 'x' } },
});
const kitchenUser = { id: 'u1', email: 'cocina@test.local', role: 'kitchen' };

async function fillAndSubmit(email: string, password: string) {
  await userEvent.type(await screen.findByLabelText('Email'), email);
  if (password) await userEvent.type(screen.getByLabelText('Contraseña'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('login del personal', () => {
  it('sin sesión, la cocina pide entrar y después vuelve a la cocina', async () => {
    const fetchMock = mockApi({
      '/api/auth/me': unauthenticated,
      'POST /api/auth/login': { user: kitchenUser },
      '/api/staff/orders/active': { orders: [], lateAfterMinutes: 10 },
    });
    const { router } = renderRoute('/kitchen');

    await fillAndSubmit(' Cocina@Test.local', 'clave-de-prueba');

    expect(await screen.findByRole('heading', { name: 'Cocina' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/kitchen');
    const [, init] = fetchMock.mock.calls.find(([url]) => url === '/api/auth/login')!;
    expect(JSON.parse(init!.body as string)).toEqual({
      email: 'cocina@test.local',
      password: 'clave-de-prueba',
    });
  });

  it('muestra el error si las credenciales no son correctas', async () => {
    mockApi({
      '/api/auth/me': unauthenticated,
      'POST /api/auth/login': () => ({
        status: 401,
        body: { error: { code: 'INVALID_CREDENTIALS', message: 'x' } },
      }),
    });
    renderRoute('/login');

    await fillAndSubmit('cocina@test.local', 'incorrecta');

    expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos.');
  });

  it('valida el formulario sin llamar a la API', async () => {
    const fetchMock = mockApi({ '/api/auth/me': unauthenticated });
    renderRoute('/login');

    await fillAndSubmit('no-es-email', '');

    expect(await screen.findByText('Escribí un email válido')).toBeInTheDocument();
    expect(screen.getByText('Escribí la contraseña')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/auth/login')).toBe(false);
  });
});
