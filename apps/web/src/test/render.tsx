import type { PublicSettings } from '@comanda/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import { routes } from '../app/routes';
import { setLocale } from '../i18n';
import { createQueryClient } from '../lib/queries';

export const demoSettings: PublicSettings = {
  venueName: 'Comanda Burger & Kebab',
  primaryColor: '#c2410c',
  currency: 'EUR',
  defaultLocale: 'es',
  locales: ['es', 'en'],
  acceptingOrders: true,
  serviceTypes: ['dine_in', 'takeaway'],
  kiosk: { idleSeconds: 60, warningSeconds: 15 },
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/**
 * Simula la API: cada clave es una ruta y su valor la respuesta.
 * Las rutas que no están responden 404, como el servidor real.
 */
export function mockApi(responses: Record<string, unknown> = {}) {
  const all: Record<string, unknown> = { '/api/public/settings': demoSettings, ...responses };
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const path = String(input);
    return path in all
      ? json(all[path])
      : json({ error: { code: 'NOT_FOUND', message: 'No existe' } }, 404);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Renderiza la app completa en una ruta, con un QueryClient nuevo para cada test. */
export function renderRoute(path: string, { locale = 'es' }: { locale?: 'es' | 'en' } = {}) {
  setLocale(locale); // como si el usuario lo hubiera elegido: jsdom simula un navegador en inglés
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return {
    router,
    ...render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  };
}
