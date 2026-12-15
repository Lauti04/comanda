import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api';
import { createQueryClient } from '../../lib/queries';
import { mockApi, renderRoute } from '../../test/render';

afterEach(() => vi.restoreAllMocks());

const setOnline = (online: boolean) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);
  window.dispatchEvent(new Event(online ? 'online' : 'offline'));
};

describe('sin conexión', () => {
  it('muestra el aviso y lo quita al volver', async () => {
    mockApi();
    renderRoute('/');
    await screen.findByRole('list');

    act(() => setOnline(false));
    expect(screen.getByText(/Sin conexión/)).toBeInTheDocument();

    act(() => setOnline(true));
    expect(screen.queryByText(/Sin conexión/)).not.toBeInTheDocument();
  });

  it('un envío falla en el momento, no queda en espera para más tarde', async () => {
    setOnline(false);
    const client = createQueryClient();
    const mutation = client.getMutationCache().build(
      client,
      client.defaultMutationOptions({
        mutationFn: () => Promise.reject(new ApiError(0, 'NETWORK_ERROR', 'x')),
      }),
    );

    await expect(mutation.execute(undefined)).rejects.toThrow();
    setOnline(true);
  });
});
