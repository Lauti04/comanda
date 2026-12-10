import { describe, expect, it } from 'vitest';
import { createOrderSchema, orderStatusUpdateSchema } from '../schemas/order.js';
import { CHICKEN, KEBAB_ID, MEAT_GROUP } from './fixtures.js';

const item = {
  productId: KEBAB_ID,
  quantity: 2,
  selections: [{ groupId: MEAT_GROUP, optionIds: [CHICKEN] }],
};

const issuePaths = (input: unknown) => {
  const result = createOrderSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
};

describe('createOrderSchema', () => {
  it('acepta un pedido desde la mesa', () => {
    const input = { channel: 'qr', serviceType: 'dine_in', tableCode: 'mesa-07ab', items: [item] };

    expect(createOrderSchema.parse(input)).toEqual(input);
  });

  it('acepta un pedido para llevar desde el tótem', () => {
    const result = createOrderSchema.safeParse({
      channel: 'kiosk',
      serviceType: 'takeaway',
      items: [item],
    });

    expect(result.success).toBe(true);
  });

  it('completa selections con un array vacío si no viene', () => {
    const parsed = createOrderSchema.parse({
      channel: 'kiosk',
      serviceType: 'takeaway',
      items: [{ productId: KEBAB_ID, quantity: 1 }],
    });

    expect(parsed.items[0]?.selections).toEqual([]);
  });

  it('no acepta precios enviados por el cliente', () => {
    const parsed = createOrderSchema.parse({
      channel: 'kiosk',
      serviceType: 'takeaway',
      items: [{ ...item, unitPriceCents: 1 }],
      totalCents: 1,
    });

    expect(parsed).not.toHaveProperty('totalCents');
    expect(parsed.items[0]).not.toHaveProperty('unitPriceCents');
  });

  it.each([
    ['QR sin mesa', { channel: 'qr', serviceType: 'dine_in', items: [item] }, 'tableCode'],
    [
      'QR para llevar',
      { channel: 'qr', serviceType: 'takeaway', tableCode: 'mesa-07ab', items: [item] },
      'serviceType',
    ],
    [
      'tótem con mesa',
      { channel: 'kiosk', serviceType: 'dine_in', tableCode: 'mesa-07ab', items: [item] },
      'tableCode',
    ],
    ['pedido vacío', { channel: 'kiosk', serviceType: 'takeaway', items: [] }, 'items'],
    [
      'cantidad 0',
      { channel: 'kiosk', serviceType: 'takeaway', items: [{ ...item, quantity: 0 }] },
      'items.0.quantity',
    ],
    [
      'cantidad decimal',
      { channel: 'kiosk', serviceType: 'takeaway', items: [{ ...item, quantity: 1.5 }] },
      'items.0.quantity',
    ],
    [
      'id de producto inválido',
      { channel: 'kiosk', serviceType: 'takeaway', items: [{ ...item, productId: 'abc' }] },
      'items.0.productId',
    ],
    [
      'código de mesa con caracteres raros',
      { channel: 'qr', serviceType: 'dine_in', tableCode: '../../etc', items: [item] },
      'tableCode',
    ],
    ['canal desconocido', { channel: 'phone', serviceType: 'takeaway', items: [item] }, 'channel'],
  ])('rechaza %s', (_caso, input, path) => {
    expect(issuePaths(input)).toContain(path);
  });

  it('rechaza más de 30 líneas', () => {
    const items = Array.from({ length: 31 }, () => item);

    expect(issuePaths({ channel: 'kiosk', serviceType: 'takeaway', items })).toContain('items');
  });
});

describe('orderStatusUpdateSchema', () => {
  it('acepta solo estados conocidos', () => {
    expect(orderStatusUpdateSchema.safeParse({ status: 'ready' }).success).toBe(true);
    expect(orderStatusUpdateSchema.safeParse({ status: 'eaten' }).success).toBe(false);
  });
});
