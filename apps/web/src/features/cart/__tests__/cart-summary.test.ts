import type { MenuProduct } from '@comanda/shared';
import { describe, expect, it } from 'vitest';
import { summarizeCart } from '../cart-summary';

const product = (id: string, overrides: Partial<MenuProduct> = {}): MenuProduct => ({
  id,
  categoryId: 'c',
  name: { es: id },
  priceCents: 500,
  available: true,
  allergens: [],
  tags: [],
  optionGroups: [],
  ...overrides,
});

const line = (productId: string, quantity = 1) => ({
  key: productId,
  productId,
  quantity,
  selections: [],
});

describe('summarizeCart', () => {
  it('suma unidades y total de las líneas válidas', () => {
    const products = new Map([
      ['a', product('a')],
      ['b', product('b', { priceCents: 250 })],
    ]);

    const summary = summarizeCart([line('a', 2), line('b')], products);

    expect(summary).toMatchObject({ count: 3, totalCents: 1250, hasInvalid: false });
  });

  it('marca y no cobra lo que se agotó o desapareció de la carta', () => {
    const products = new Map([
      ['a', product('a')],
      ['b', product('b', { available: false })],
    ]);

    const summary = summarizeCart([line('a'), line('b'), line('c')], products);

    expect(summary.totalCents).toBe(500);
    expect(summary.hasInvalid).toBe(true);
    expect(summary.items.map((i) => (i.ok ? 'ok' : i.reason))).toEqual([
      'ok',
      'PRODUCT_UNAVAILABLE',
      'PRODUCT_NOT_FOUND',
    ]);
  });
});
