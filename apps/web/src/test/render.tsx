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
  reviewUrl: 'https://example.com/resena',
  kiosk: { idleSeconds: 60, warningSeconds: 15 },
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Respuesta simulada dinámica: recibe la request y decide qué devolver. */
export type MockHandler = (init: RequestInit | undefined) => { status?: number; body: unknown };

/**
 * Simula la API: cada clave es "/ruta" (GET) o "POST /ruta", y su valor la respuesta
 * o una función que la calcula. Lo que no está responde 404, como el servidor real.
 */
export function mockApi(responses: Record<string, unknown> = {}) {
  const all: Record<string, unknown> = { '/api/public/settings': demoSettings, ...responses };
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    const method = init?.method ?? 'GET';
    const key = method === 'GET' ? path : `${method} ${path}`;
    if (!(key in all)) return json({ error: { code: 'NOT_FOUND', message: 'No existe' } }, 404);
    const value = all[key];
    if (typeof value === 'function') {
      const { status = 200, body } = (value as MockHandler)(init);
      return json(body, status);
    }
    return json(value);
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
