import { describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch } from '../api';

const respond = (body: unknown, status: number) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );

describe('apiFetch', () => {
  it('devuelve el JSON de la respuesta', async () => {
    respond({ number: 7 }, 200);

    await expect(apiFetch('/api/public/tables/x')).resolves.toEqual({ number: 7 });
  });

  it('convierte los errores de la API en ApiError con su código', async () => {
    respond({ error: { code: 'TABLE_NOT_FOUND', message: 'La mesa no existe' } }, 404);

    const error = await apiFetch('/api/public/tables/x').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, code: 'TABLE_NOT_FOUND' });
  });

  it('distingue un corte de red', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(apiFetch('/api/x')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('manda JSON cuando hay body', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/api/orders', { method: 'POST', body: '{}' });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/orders',
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }),
    );
  });
});
