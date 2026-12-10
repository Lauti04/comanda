import type { PricingProduct } from '../pricing.js';

/** Ids legibles de 24 caracteres hexadecimales, para que los tests se entiendan. */
export const id = (n: number) => n.toString(16).padStart(24, '0');

export const KEBAB_ID = id(1);
export const MEAT_GROUP = id(10);
export const SAUCE_GROUP = id(20);
export const EXTRAS_GROUP = id(30);
export const CHICKEN = id(11);
export const BEEF = id(12);
export const FALAFEL = id(13);
export const GARLIC = id(21);
export const SPICY = id(22);
export const YOGURT = id(23);
export const CHEESE = id(31);
export const FRIES_INSIDE = id(32);

/** Un kebab con carne obligatoria, hasta 2 salsas y extras con precio. */
export const kebab: PricingProduct = {
  id: KEBAB_ID,
  name: { es: 'Kebab', en: 'Kebab' },
  priceCents: 650,
  available: true,
  optionGroups: [
    {
      id: MEAT_GROUP,
      name: { es: 'Carne', en: 'Meat' },
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: CHICKEN, name: { es: 'Pollo' }, priceDeltaCents: 0, available: true },
        { id: BEEF, name: { es: 'Ternera' }, priceDeltaCents: 50, available: true },
        { id: FALAFEL, name: { es: 'Falafel' }, priceDeltaCents: 0, available: false },
      ],
    },
    {
      id: SAUCE_GROUP,
      name: { es: 'Salsas', en: 'Sauces' },
      minSelect: 0,
      maxSelect: 2,
      options: [
        { id: GARLIC, name: { es: 'Ajo' }, priceDeltaCents: 0, available: true },
        { id: SPICY, name: { es: 'Picante' }, priceDeltaCents: 0, available: true },
        { id: YOGURT, name: { es: 'Yogur' }, priceDeltaCents: 0, available: true },
      ],
    },
    {
      id: EXTRAS_GROUP,
      name: { es: 'Extras', en: 'Extras' },
      minSelect: 0,
      maxSelect: 2,
      options: [
        { id: CHEESE, name: { es: 'Queso' }, priceDeltaCents: 80, available: true },
        { id: FRIES_INSIDE, name: { es: 'Patatas dentro' }, priceDeltaCents: 100, available: true },
      ],
    },
  ],
};
