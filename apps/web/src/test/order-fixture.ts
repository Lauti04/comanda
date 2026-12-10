import type { OrderDto } from '@comanda/shared';
import { IDS } from './menu-fixture';

export const ORDER_ID = 'a'.repeat(24);

export function orderFixture(overrides: Partial<OrderDto> = {}): OrderDto {
  return {
    id: ORDER_ID,
    number: 42,
    businessDate: '2026-12-10',
    channel: 'qr',
    serviceType: 'dine_in',
    tableNumber: 4,
    items: [
      {
        productId: IDS.kebab,
        name: { es: 'Kebab', en: 'Kebab' },
        quantity: 2,
        unitPriceCents: 700,
        selections: [
          { groupName: { es: 'Carne' }, optionName: { es: 'Ternera' }, priceDeltaCents: 50 },
        ],
        lineTotalCents: 1400,
      },
    ],
    totalCents: 1400,
    status: 'received',
    statusHistory: [{ status: 'received', at: '2026-12-10T12:00:00.000Z' }],
    createdAt: '2026-12-10T12:00:00.000Z',
    updatedAt: '2026-12-10T12:00:00.000Z',
    ...overrides,
  };
}
