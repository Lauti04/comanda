import { summarizeDay, type AdminTable, type SettingsInput } from '@comanda/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { installFakeEventSource } from '../../test/fake-event-source';
import { IDS, menuFixture } from '../../test/menu-fixture';
import { orderFixture } from '../../test/order-fixture';
import { demoSettings, mockApi, renderRoute } from '../../test/render';

beforeEach(() => installFakeEventSource());

const { locales: _locales, ...publicSettings } = demoSettings;
const settings: SettingsInput = {
  ...publicSettings,
  timezone: 'Europe/Madrid',
  kitchen: { lateAfterMinutes: 10 },
};
const tables: AdminTable[] = [
  { id: 'a'.repeat(24), number: 1, code: 'codigo-uno', active: true },
  { id: 'b'.repeat(24), number: 2, code: 'codigo-dos', active: false },
];
const orders = [
  orderFixture(),
  orderFixture({ id: 'c'.repeat(24), number: 41, status: 'cancelled' }),
];

function setup(path: string, responses: Record<string, unknown> = {}, role = 'admin') {
  const fetchMock = mockApi({
    '/api/auth/me': { user: { id: 'u1', email: 'x@test.local', role } },
    '/api/admin/menu': {
      categories: menuFixture.categories.map((c) => ({ ...c, active: true })),
    },
    '/api/admin/tables': tables,
    '/api/admin/settings': settings,
    '/api/admin/orders': { date: '2026-12-10', orders, stats: summarizeDay(orders) },
    ...responses,
  });
  const { router } = renderRoute(path);
  /** Cuerpo enviado en la primera request con ese método. */
  const sent = (method: string) => {
    const call = fetchMock.mock.calls.find(([, init]) => init?.method === method);
    return call && { path: String(call[0]), body: JSON.parse((call[1]!.body as string) ?? 'null') };
  };
  return { router, sent };
}

const ok = () => ({ body: {} });

describe('panel de administración', () => {
  it('el rol de cocina no puede entrar', async () => {
    setup('/admin', {}, 'kitchen');

    expect(
      await screen.findByRole('heading', { name: 'No tenés acceso a esta pantalla' }),
    ).toBeInTheDocument();
  });

  it('muestra el resumen del día y filtra los pedidos por estado', async () => {
    setup('/admin');

    expect(await screen.findByText('042')).toBeInTheDocument();
    expect(screen.getByText('041')).toBeInTheDocument();
    expect(screen.getByText('Facturación').nextSibling).toHaveTextContent('14,00');

    await userEvent.selectOptions(screen.getByLabelText('Filtrar por estado'), 'cancelled');
    expect(screen.queryByText('042')).not.toBeInTheDocument();
    expect(screen.getByText('041')).toBeInTheDocument();
  });

  it('marca un producto como agotado con un toque', async () => {
    const { sent } = setup('/admin/menu', {
      [`PATCH /api/admin/products/${IDS.kebab}/availability`]: ok,
    });

    await userEvent.click(await screen.findByRole('switch', { name: 'Kebab disponible' }));

    await waitFor(() => expect(sent('PATCH')?.body).toEqual({ available: false }));
  });

  it('edita un producto: cambia el precio y conserva los ids de las opciones', async () => {
    const { sent, router } = setup(`/admin/menu/products/${IDS.kebab}`, {
      [`PUT /api/admin/products/${IDS.kebab}`]: ok,
    });

    const price = await screen.findByLabelText('Precio');
    await userEvent.clear(price);
    await userEvent.type(price, '7,25');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/menu'));
    const body = sent('PUT')!.body;
    expect(body.priceCents).toBe(725);
    expect(body.optionGroups[0].id).toBe(IDS.meatGroup);
    expect(body.optionGroups[0].options.map((o: { id: string }) => o.id)).toContain(IDS.beef);
  });

  it('no guarda un producto con datos inválidos', async () => {
    const { sent } = setup('/admin/menu/products/new');

    await userEvent.type(await screen.findByLabelText('Precio'), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Hay campos para revisar.');
    expect(screen.getByLabelText('Precio')).toBeInvalid();
    expect(screen.getByLabelText('Nombre (ES)')).toBeInvalid();
    expect(sent('POST')).toBeUndefined();
  });

  it('crea un producto con un grupo de opciones', async () => {
    const { sent } = setup('/admin/menu/products/new', { 'POST /api/admin/products': ok });

    await userEvent.type(await screen.findByLabelText('Nombre (ES)'), 'Café');
    await userEvent.type(screen.getByLabelText('Precio'), '1.5');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar grupo' }));
    const group = within(screen.getByRole('group', { name: 'Grupo 1' }));
    await userEvent.type(group.getByLabelText('Nombre (ES)'), 'Leche');
    await userEvent.type(group.getByLabelText('Opción 1 (ES)'), 'Avena');
    fireEvent.change(group.getByLabelText('Suma'), { target: { value: '0,30' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(sent('POST')).toBeDefined());
    expect(sent('POST')!.body).toMatchObject({
      name: { es: 'Café' },
      priceCents: 150,
      optionGroups: [
        {
          name: { es: 'Leche' },
          minSelect: 0,
          maxSelect: 1,
          options: [{ name: { es: 'Avena' }, priceDeltaCents: 30 }],
        },
      ],
    });
    expect(sent('POST')!.body).not.toHaveProperty('description');
  });

  it('cambiar el código de una mesa pide confirmación', async () => {
    const path = `/tables/${tables[0]!.id}/code`;
    const { sent } = setup('/admin/tables', { [`POST /api/admin${path}`]: ok });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Cambiar el código de la mesa 1' }),
    );
    expect(sent('POST')).toBeUndefined();
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar código' }));

    await waitFor(() => expect(sent('POST')?.path).toBe(`/api/admin${path}`));
  });

  it('explica si el número de mesa ya existe', async () => {
    setup('/admin/tables', {
      'POST /api/admin/tables': () => ({
        status: 409,
        body: { error: { code: 'TABLE_NUMBER_TAKEN', message: 'x' } },
      }),
    });

    expect(await screen.findByLabelText('Número de mesa')).toHaveValue(3);
    await userEvent.click(screen.getByRole('button', { name: 'Agregar mesa' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya hay una mesa con ese número.');
  });

  it('guarda los ajustes y quita los enlaces vacíos', async () => {
    const { sent } = setup('/admin/settings', { 'PUT /api/admin/settings': ok });

    const name = await screen.findByLabelText('Nombre del local');
    await userEvent.clear(name);
    await userEvent.type(name, 'Café Central');
    await userEvent.clear(screen.getByLabelText(/Enlace para reseñas/));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Cambios guardados');
    const { body } = sent('PUT')!;
    expect(body).toMatchObject({ venueName: 'Café Central', timezone: 'Europe/Madrid' });
    expect(body).not.toHaveProperty('reviewUrl');
  });
});
