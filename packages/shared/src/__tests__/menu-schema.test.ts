import { describe, expect, it } from 'vitest';
import { optionGroupInputSchema, productInputSchema } from '../schemas/menu.js';
import { id } from './fixtures.js';

const option = (es: string, priceDeltaCents = 0) => ({ name: { es }, priceDeltaCents });

const validProduct = {
  categoryId: id(1),
  name: { es: 'Kebab mixto', en: 'Mixed kebab' },
  priceCents: 750,
};

describe('productInputSchema', () => {
  it('completa los valores por defecto', () => {
    expect(productInputSchema.parse(validProduct)).toEqual({
      ...validProduct,
      allergens: [],
      tags: [],
      available: true,
      sortOrder: 0,
      optionGroups: [],
    });
  });

  it('acepta un nombre en un solo idioma', () => {
    const result = productInputSchema.safeParse({ ...validProduct, name: { en: 'Mixed kebab' } });

    expect(result.success).toBe(true);
  });

  it('rechaza un nombre vacío en todos los idiomas', () => {
    const result = productInputSchema.safeParse({ ...validProduct, name: { es: '  ', en: '' } });

    expect(result.success).toBe(false);
  });

  it.each([
    ['precio decimal', { priceCents: 7.5 }],
    ['precio negativo', { priceCents: -100 }],
    ['alérgeno desconocido', { allergens: ['pineapple'] }],
    ['alérgeno repetido', { allergens: ['gluten', 'gluten'] }],
    ['imagen con protocolo raro', { imageUrl: 'javascript:alert(1)' }],
  ])('rechaza %s', (_caso, patch) => {
    expect(productInputSchema.safeParse({ ...validProduct, ...patch }).success).toBe(false);
  });

  it('acepta imágenes por URL o por ruta propia', () => {
    for (const imageUrl of ['https://example.com/kebab.jpg', '/images/kebab.svg']) {
      expect(productInputSchema.safeParse({ ...validProduct, imageUrl }).success).toBe(true);
    }
  });
});

describe('optionGroupInputSchema', () => {
  const group = {
    name: { es: 'Salsas' },
    minSelect: 0,
    maxSelect: 2,
    options: [option('Ajo'), option('Picante'), option('Yogur')],
  };

  it('acepta un grupo válido', () => {
    expect(optionGroupInputSchema.safeParse(group).success).toBe(true);
  });

  it('rechaza un mínimo mayor que el máximo', () => {
    const result = optionGroupInputSchema.safeParse({ ...group, minSelect: 3, maxSelect: 2 });

    expect(result.error?.issues[0]?.path).toEqual(['minSelect']);
  });

  it('rechaza un máximo mayor que la cantidad de opciones', () => {
    const result = optionGroupInputSchema.safeParse({ ...group, maxSelect: 4 });

    expect(result.error?.issues[0]?.path).toEqual(['maxSelect']);
  });

  it('rechaza un grupo sin opciones', () => {
    expect(optionGroupInputSchema.safeParse({ ...group, options: [] }).success).toBe(false);
  });
});
