import { describe, expect, it } from 'vitest';
import { calculateOrderTotal, priceOrderItem } from '../pricing.js';
import {
  BEEF,
  CHEESE,
  CHICKEN,
  EXTRAS_GROUP,
  FALAFEL,
  FRIES_INSIDE,
  GARLIC,
  id,
  kebab,
  MEAT_GROUP,
  SAUCE_GROUP,
  SPICY,
  YOGURT,
} from './fixtures.js';

const withMeat = (meat = CHICKEN) => ({ groupId: MEAT_GROUP, optionIds: [meat] });

describe('priceOrderItem', () => {
  it('cobra el precio base cuando las opciones elegidas no suman nada', () => {
    const result = priceOrderItem(kebab, { quantity: 1, selections: [withMeat()] });

    expect(result).toMatchObject({ ok: true, line: { unitPriceCents: 650, lineTotalCents: 650 } });
  });

  it('suma el precio de cada opción y multiplica por la cantidad', () => {
    const result = priceOrderItem(kebab, {
      quantity: 3,
      selections: [withMeat(BEEF), { groupId: EXTRAS_GROUP, optionIds: [CHEESE, FRIES_INSIDE] }],
    });

    // 650 + 50 (ternera) + 80 (queso) + 100 (patatas) = 880 por unidad
    expect(result).toMatchObject({ ok: true, line: { unitPriceCents: 880, lineTotalCents: 2640 } });
  });

  it('guarda las opciones en el orden de la carta, no en el del clic', () => {
    const result = priceOrderItem(kebab, {
      quantity: 1,
      selections: [{ groupId: SAUCE_GROUP, optionIds: [YOGURT, GARLIC] }, withMeat()],
    });

    if (!result.ok) throw new Error('debería ser válido');
    expect(result.line.selections.map((s) => s.optionId)).toEqual([CHICKEN, GARLIC, YOGURT]);
    expect(result.line.selections[0]).toMatchObject({
      groupName: { es: 'Carne', en: 'Meat' },
      optionName: { es: 'Pollo' },
    });
  });

  it.each([
    {
      caso: 'falta un grupo obligatorio',
      selections: [],
      error: { code: 'TOO_FEW_OPTIONS', groupId: MEAT_GROUP },
    },
    {
      caso: 'se eligen más opciones que el máximo',
      selections: [withMeat(), { groupId: SAUCE_GROUP, optionIds: [GARLIC, SPICY, YOGURT] }],
      error: { code: 'TOO_MANY_OPTIONS', groupId: SAUCE_GROUP },
    },
    {
      caso: 'el grupo no existe en el producto',
      selections: [withMeat(), { groupId: id(999), optionIds: [GARLIC] }],
      error: { code: 'UNKNOWN_GROUP', groupId: id(999) },
    },
    {
      caso: 'el mismo grupo viene dos veces',
      selections: [withMeat(), withMeat(BEEF)],
      error: { code: 'DUPLICATE_GROUP', groupId: MEAT_GROUP },
    },
    {
      caso: 'la opción es de otro grupo',
      selections: [{ groupId: MEAT_GROUP, optionIds: [CHEESE] }],
      error: { code: 'UNKNOWN_OPTION', groupId: MEAT_GROUP, optionId: CHEESE },
    },
    {
      caso: 'la misma opción se repite',
      selections: [withMeat(), { groupId: EXTRAS_GROUP, optionIds: [CHEESE, CHEESE] }],
      error: { code: 'DUPLICATE_OPTION', groupId: EXTRAS_GROUP },
    },
    {
      caso: 'la opción está agotada',
      selections: [withMeat(FALAFEL)],
      error: { code: 'OPTION_UNAVAILABLE', groupId: MEAT_GROUP, optionId: FALAFEL },
    },
  ])('rechaza cuando $caso', ({ selections, error }) => {
    expect(priceOrderItem(kebab, { quantity: 1, selections })).toEqual({
      ok: false,
      error: { productId: kebab.id, ...error },
    });
  });

  it('rechaza un producto agotado', () => {
    const result = priceOrderItem(
      { ...kebab, available: false },
      { quantity: 1, selections: [withMeat()] },
    );

    expect(result).toMatchObject({ ok: false, error: { code: 'PRODUCT_UNAVAILABLE' } });
  });
});

describe('calculateOrderTotal', () => {
  it('suma todas las líneas', () => {
    expect(calculateOrderTotal([{ lineTotalCents: 650 }, { lineTotalCents: 2640 }])).toBe(3290);
  });

  it('da 0 para un pedido vacío', () => {
    expect(calculateOrderTotal([])).toBe(0);
  });
});
