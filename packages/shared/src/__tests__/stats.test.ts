import { describe, expect, it } from 'vitest';
import type { OrderLineDto } from '../api-types.js';
import { parsePrice, priceToInput } from '../money.js';
import { summarizeDay } from '../stats.js';

const item = (productId: string, quantity: number): OrderLineDto => ({
  productId,
  name: { es: productId },
  quantity,
  unitPriceCents: 100,
  selections: [],
  lineTotalCents: quantity * 100,
});

describe('summarizeDay', () => {
  it('suma facturación y productos sin contar los cancelados', () => {
    const stats = summarizeDay([
      { status: 'completed', totalCents: 1000, items: [item('kebab', 2), item('agua', 1)] },
      { status: 'received', totalCents: 505, items: [item('agua', 3)] },
      { status: 'cancelled', totalCents: 9999, items: [item('pizza', 9)] },
    ]);

    expect(stats).toMatchObject({
      orders: 2,
      cancelled: 1,
      revenueCents: 1505,
      averageTicketCents: 753,
    });
    expect(stats.topProducts.map((p) => [p.productId, p.quantity])).toEqual([
      ['agua', 4],
      ['kebab', 2],
    ]);
  });

  it('un día sin pedidos da todo en cero', () => {
    expect(summarizeDay([])).toEqual({
      orders: 0,
      cancelled: 0,
      revenueCents: 0,
      averageTicketCents: 0,
      topProducts: [],
    });
  });
});

describe('parsePrice', () => {
  it.each([
    ['8,50', 850],
    ['8.5', 850],
    ['8', 800],
    [' 8.20 ', 820],
    ['0', 0],
  ])('convierte %s', (text, cents) => expect(parsePrice(text)).toBe(cents));

  it.each(['', 'abc', '-1', '1.234', '1,2,3'])('rechaza "%s"', (text) =>
    expect(parsePrice(text)).toBeNull(),
  );

  it('ida y vuelta', () => expect(parsePrice(priceToInput(1990))).toBe(1990));
});
