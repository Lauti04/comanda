import type { BoardResponse } from '@comanda/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { FakeEventSource, installFakeEventSource } from '../../test/fake-event-source';
import { mockApi, renderRoute } from '../../test/render';

beforeEach(() => installFakeEventSource());

describe('pantalla de retiro', () => {
  it('mueve el número a "listo" cuando la cocina lo termina', async () => {
    let board: BoardResponse = { preparing: [41, 42], ready: [40] };
    mockApi({ '/api/public/board': () => ({ body: board }) });
    renderRoute('/board');

    const ready = await screen.findByRole('region', { name: 'Listo para retirar' });
    const preparing = screen.getByRole('region', { name: 'En preparación' });
    expect(within(preparing).getByText('042')).toBeInTheDocument();
    expect(within(ready).getByText('040')).toBeInTheDocument();

    board = { preparing: [41], ready: [40, 42] };
    act(() =>
      FakeEventSource.broadcast('order.updated', {
        type: 'order.updated',
        id: 'x',
        number: 42,
        status: 'ready',
      }),
    );

    expect(await within(ready).findByText('042')).toBeInTheDocument();
    await waitFor(() => expect(within(preparing).queryByText('042')).not.toBeInTheDocument());
  });

  it('sin pedidos muestra un mensaje en cada columna', async () => {
    mockApi({ '/api/public/board': { preparing: [], ready: [] } });
    renderRoute('/board');

    expect(await screen.findByText('Acá va a aparecer tu número')).toBeInTheDocument();
    expect(screen.getByText('No hay pedidos en preparación')).toBeInTheDocument();
  });
});
