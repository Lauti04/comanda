import type { MenuResponse } from '@comanda/shared';

const id = (n: number) => n.toString(16).padStart(24, '0');

export const IDS = {
  kebab: id(1),
  meatGroup: id(10),
  chicken: id(11),
  beef: id(12),
  iceCream: id(2),
  flavourGroup: id(20),
  vanilla: id(21),
  chocolate: id(22),
  strawberry: id(23),
  pizza: id(3),
};

/** Carta chica pero con todos los casos: opción preseleccionada, grupo multi obligatorio, agotado. */
export const menuFixture: MenuResponse = {
  categories: [
    {
      id: id(100),
      name: { es: 'Kebabs', en: 'Kebabs' },
      icon: '🥙',
      products: [
        {
          id: IDS.kebab,
          categoryId: id(100),
          name: { es: 'Kebab', en: 'Kebab' },
          description: { es: 'Con ensalada', en: 'With salad' },
          priceCents: 650,
          available: true,
          allergens: ['gluten'],
          tags: ['spicy'],
          optionGroups: [
            {
              id: IDS.meatGroup,
              name: { es: 'Carne', en: 'Meat' },
              minSelect: 1,
              maxSelect: 1,
              options: [
                {
                  id: IDS.chicken,
                  name: { es: 'Pollo', en: 'Chicken' },
                  priceDeltaCents: 0,
                  available: true,
                },
                {
                  id: IDS.beef,
                  name: { es: 'Ternera', en: 'Beef' },
                  priceDeltaCents: 50,
                  available: true,
                },
              ],
            },
          ],
        },
        {
          id: IDS.pizza,
          categoryId: id(100),
          name: { es: 'Pizza vegetal', en: 'Veggie pizza' },
          priceCents: 1000,
          available: false,
          allergens: [],
          tags: [],
          optionGroups: [],
        },
      ],
    },
    {
      id: id(200),
      name: { es: 'Postres', en: 'Desserts' },
      icon: '🍰',
      products: [
        {
          id: IDS.iceCream,
          categoryId: id(200),
          name: { es: 'Helado', en: 'Ice cream' },
          priceCents: 300,
          available: true,
          allergens: ['milk'],
          tags: [],
          optionGroups: [
            {
              id: IDS.flavourGroup,
              name: { es: 'Sabor', en: 'Flavour' },
              minSelect: 1,
              maxSelect: 2,
              options: [
                { id: IDS.vanilla, name: { es: 'Vainilla' }, priceDeltaCents: 0, available: true },
                {
                  id: IDS.chocolate,
                  name: { es: 'Chocolate' },
                  priceDeltaCents: 0,
                  available: true,
                },
                { id: IDS.strawberry, name: { es: 'Fresa' }, priceDeltaCents: 0, available: true },
              ],
            },
          ],
        },
      ],
    },
  ],
};
