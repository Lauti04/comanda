import type { Allergen, OrderStatus, ProductTag } from '@comanda/shared';

/**
 * Carta de ejemplo de "Comanda Burger & Kebab". Mezcla a propósito hamburguesas, kebabs,
 * pizzas y bebidas para mostrar que el mismo modelo sirve para cualquier tipo de local.
 * Precios en céntimos.
 */

type Text = { es: string; en: string };
const t = (es: string, en: string): Text => ({ es, en });

interface SeedOption {
  name: Text;
  priceDeltaCents?: number;
}
interface SeedGroup {
  name: Text;
  minSelect: number;
  maxSelect: number;
  options: SeedOption[];
}
export interface SeedProduct {
  name: Text;
  description?: Text;
  priceCents: number;
  image: string;
  allergens?: Allergen[];
  tags?: ProductTag[];
  available?: boolean;
  optionGroups?: SeedGroup[];
}
export interface SeedCategory {
  name: Text;
  icon: string;
  products: SeedProduct[];
}

const opt = (es: string, en: string, priceDeltaCents = 0): SeedOption => ({
  name: t(es, en),
  priceDeltaCents,
});

// ---------- Grupos de opciones reutilizados ----------

const burgerExtras: SeedGroup = {
  name: t('Extras', 'Extras'),
  minSelect: 0,
  maxSelect: 4,
  options: [
    opt('Queso cheddar', 'Cheddar cheese', 80),
    opt('Bacon', 'Bacon', 120),
    opt('Huevo frito', 'Fried egg', 100),
    opt('Cebolla caramelizada', 'Caramelised onion', 70),
  ],
};

const burgerRemove: SeedGroup = {
  name: t('Quitar ingredientes', 'Remove ingredients'),
  minSelect: 0,
  maxSelect: 4,
  options: [
    opt('Sin cebolla', 'No onion'),
    opt('Sin tomate', 'No tomato'),
    opt('Sin lechuga', 'No lettuce'),
    opt('Sin pepinillos', 'No pickles'),
  ],
};

const makeItAMeal: SeedGroup = {
  name: t('¿Lo hacemos menú?', 'Make it a meal?'),
  minSelect: 0,
  maxSelect: 1,
  options: [opt('Menú: patatas + bebida', 'Meal: fries + drink', 300)],
};

const kebabMeat: SeedGroup = {
  name: t('Carne', 'Meat'),
  minSelect: 1,
  maxSelect: 1,
  options: [
    opt('Pollo', 'Chicken'),
    opt('Ternera', 'Beef', 50),
    opt('Mixto', 'Mixed', 50),
    opt('Falafel', 'Falafel'),
  ],
};

const kebabSauces: SeedGroup = {
  name: t('Salsas (hasta 2)', 'Sauces (up to 2)'),
  minSelect: 0,
  maxSelect: 2,
  options: [
    opt('Yogur y ajo', 'Garlic yoghurt'),
    opt('Picante', 'Hot sauce'),
    opt('Barbacoa', 'BBQ'),
    opt('Samurái', 'Samurai'),
  ],
};

const kebabExtras: SeedGroup = {
  name: t('Extras', 'Extras'),
  minSelect: 0,
  maxSelect: 3,
  options: [
    opt('Queso', 'Cheese', 80),
    opt('Patatas dentro', 'Fries inside', 80),
    opt('Jalapeños', 'Jalapeños', 50),
  ],
};

const kebabRemove: SeedGroup = {
  name: t('Quitar ingredientes', 'Remove ingredients'),
  minSelect: 0,
  maxSelect: 3,
  options: [
    opt('Sin cebolla', 'No onion'),
    opt('Sin tomate', 'No tomato'),
    opt('Sin lechuga', 'No lettuce'),
  ],
};

const pizzaSize: SeedGroup = {
  name: t('Tamaño', 'Size'),
  minSelect: 1,
  maxSelect: 1,
  options: [
    opt('Mediana (30 cm)', 'Medium (30 cm)'),
    opt('Familiar (40 cm)', 'Large (40 cm)', 400),
  ],
};

const pizzaExtras: SeedGroup = {
  name: t('Ingredientes extra', 'Extra toppings'),
  minSelect: 0,
  maxSelect: 4,
  options: [
    opt('Mozzarella extra', 'Extra mozzarella', 100),
    opt('Champiñones', 'Mushrooms', 80),
    opt('Aceitunas', 'Olives', 80),
    opt('Jalapeños', 'Jalapeños', 80),
  ],
};

const sideSize: SeedGroup = {
  name: t('Tamaño', 'Size'),
  minSelect: 1,
  maxSelect: 1,
  options: [opt('Normal', 'Regular'), opt('Grande', 'Large', 100)],
};

const dipSauce: SeedGroup = {
  name: t('Salsa para mojar', 'Dipping sauce'),
  minSelect: 0,
  maxSelect: 2,
  options: [
    opt('Kétchup', 'Ketchup'),
    opt('Mayonesa', 'Mayonnaise'),
    opt('Barbacoa', 'BBQ'),
    opt('Cheddar caliente', 'Hot cheddar', 60),
  ],
};

const sodaFlavour: SeedGroup = {
  name: t('Sabor', 'Flavour'),
  minSelect: 1,
  maxSelect: 1,
  options: [
    opt('Cola', 'Cola'),
    opt('Cola zero', 'Cola zero'),
    opt('Naranja', 'Orange'),
    opt('Limón', 'Lemon'),
  ],
};

const iceCreamFlavour: SeedGroup = {
  name: t('Sabor', 'Flavour'),
  minSelect: 1,
  maxSelect: 2,
  options: [opt('Vainilla', 'Vanilla'), opt('Chocolate', 'Chocolate'), opt('Fresa', 'Strawberry')],
};

const BURGER_ALLERGENS: Allergen[] = ['gluten', 'eggs', 'milk', 'sesame', 'mustard'];
const KEBAB_ALLERGENS: Allergen[] = ['gluten', 'milk', 'sesame'];
const PIZZA_ALLERGENS: Allergen[] = ['gluten', 'milk'];

export const DEMO_CATEGORIES: SeedCategory[] = [
  {
    name: t('Hamburguesas', 'Burgers'),
    icon: '🍔',
    products: [
      {
        name: t('Clásica', 'Classic'),
        description: t(
          'Ternera 150 g, lechuga, tomate, cebolla y salsa de la casa.',
          '150 g beef patty, lettuce, tomato, onion and house sauce.',
        ),
        priceCents: 850,
        image: 'burger-classic',
        allergens: BURGER_ALLERGENS,
        optionGroups: [burgerExtras, burgerRemove, makeItAMeal],
      },
      {
        name: t('Doble cheese', 'Double cheese'),
        description: t(
          'Dos carnes, doble cheddar, pepinillos y kétchup.',
          'Two patties, double cheddar, pickles and ketchup.',
        ),
        priceCents: 1090,
        image: 'burger-double',
        allergens: BURGER_ALLERGENS,
        tags: ['new'],
        optionGroups: [burgerExtras, burgerRemove, makeItAMeal],
      },
      {
        name: t('Pollo crujiente', 'Crispy chicken'),
        description: t(
          'Pechuga rebozada, lechuga y mayonesa de lima.',
          'Breaded chicken breast, lettuce and lime mayo.',
        ),
        priceCents: 950,
        image: 'burger-chicken',
        allergens: BURGER_ALLERGENS,
        optionGroups: [burgerExtras, burgerRemove, makeItAMeal],
      },
      {
        name: t('Veggie', 'Veggie'),
        description: t(
          'Hamburguesa de garbanzos y remolacha con aguacate.',
          'Chickpea and beetroot patty with avocado.',
        ),
        priceCents: 990,
        image: 'burger-veggie',
        allergens: ['gluten', 'sesame', 'mustard'],
        tags: ['vegan'],
        optionGroups: [burgerRemove, makeItAMeal],
      },
    ],
  },
  {
    name: t('Kebabs y wraps', 'Kebabs & wraps'),
    icon: '🥙',
    products: [
      {
        name: t('Kebab en pan de pita', 'Pita kebab'),
        description: t(
          'Carne a elegir, ensalada fresca y salsas en pan de pita.',
          'Your choice of meat, fresh salad and sauces in pita bread.',
        ),
        priceCents: 650,
        image: 'kebab-pita',
        allergens: KEBAB_ALLERGENS,
        optionGroups: [kebabMeat, kebabSauces, kebabExtras, kebabRemove],
      },
      {
        name: t('Dürüm', 'Dürüm wrap'),
        description: t(
          'El kebab de siempre enrollado en pan fino a la plancha.',
          'The classic kebab rolled in grilled flatbread.',
        ),
        priceCents: 700,
        image: 'kebab-durum',
        allergens: KEBAB_ALLERGENS,
        optionGroups: [kebabMeat, kebabSauces, kebabExtras, kebabRemove],
      },
      {
        name: t('Plato kebab', 'Kebab plate'),
        description: t(
          'Carne, patatas fritas, ensalada y salsas en plato.',
          'Meat, fries, salad and sauces on a plate.',
        ),
        priceCents: 950,
        image: 'kebab-plate',
        allergens: ['milk'],
        optionGroups: [kebabMeat, kebabSauces, kebabRemove],
      },
      {
        name: t('Wrap de falafel', 'Falafel wrap'),
        description: t(
          'Falafel casero, hummus, pepino y tomate.',
          'Homemade falafel, hummus, cucumber and tomato.',
        ),
        priceCents: 690,
        image: 'falafel-wrap',
        allergens: ['gluten', 'sesame'],
        tags: ['vegan'],
        optionGroups: [kebabSauces, kebabRemove],
      },
    ],
  },
  {
    name: t('Pizzas', 'Pizzas'),
    icon: '🍕',
    products: [
      {
        name: t('Margarita', 'Margherita'),
        description: t('Tomate, mozzarella y albahaca.', 'Tomato, mozzarella and basil.'),
        priceCents: 900,
        image: 'pizza-margherita',
        allergens: PIZZA_ALLERGENS,
        tags: ['vegetarian'],
        optionGroups: [pizzaSize, pizzaExtras],
      },
      {
        name: t('Pepperoni', 'Pepperoni'),
        description: t('Tomate, mozzarella y pepperoni.', 'Tomato, mozzarella and pepperoni.'),
        priceCents: 1050,
        image: 'pizza-pepperoni',
        allergens: PIZZA_ALLERGENS,
        tags: ['spicy'],
        optionGroups: [pizzaSize, pizzaExtras],
      },
      {
        name: t('Barbacoa', 'BBQ'),
        description: t(
          'Salsa barbacoa, ternera, bacon y cebolla.',
          'BBQ sauce, beef, bacon and onion.',
        ),
        priceCents: 1150,
        image: 'pizza-bbq',
        allergens: PIZZA_ALLERGENS,
        optionGroups: [pizzaSize, pizzaExtras],
      },
      {
        name: t('Vegetal', 'Veggie'),
        description: t(
          'Pimiento, champiñones, cebolla, aceitunas y maíz.',
          'Peppers, mushrooms, onion, olives and sweetcorn.',
        ),
        priceCents: 1000,
        image: 'pizza-veggie',
        allergens: PIZZA_ALLERGENS,
        tags: ['vegetarian'],
        // Agotada a propósito: así la demo muestra cómo se ve un producto sin stock.
        available: false,
        optionGroups: [pizzaSize, pizzaExtras],
      },
    ],
  },
  {
    name: t('Para picar', 'Sides'),
    icon: '🍟',
    products: [
      {
        name: t('Patatas fritas', 'Fries'),
        priceCents: 300,
        image: 'fries',
        tags: ['vegan'],
        optionGroups: [sideSize, dipSauce],
      },
      {
        name: t('Patatas kebab', 'Kebab fries'),
        description: t(
          'Patatas con carne de kebab, queso y salsas.',
          'Fries topped with kebab meat, cheese and sauces.',
        ),
        priceCents: 550,
        image: 'kebab-fries',
        allergens: ['milk'],
        optionGroups: [kebabMeat, kebabSauces],
      },
      {
        name: t('Nuggets de pollo', 'Chicken nuggets'),
        priceCents: 500,
        image: 'nuggets',
        allergens: ['gluten', 'eggs'],
        optionGroups: [
          {
            name: t('Unidades', 'Pieces'),
            minSelect: 1,
            maxSelect: 1,
            options: [opt('6 unidades', '6 pieces'), opt('9 unidades', '9 pieces', 150)],
          },
          dipSauce,
        ],
      },
      {
        name: t('Aros de cebolla', 'Onion rings'),
        priceCents: 400,
        image: 'onion-rings',
        allergens: ['gluten', 'milk'],
        tags: ['vegetarian'],
        optionGroups: [dipSauce],
      },
    ],
  },
  {
    name: t('Bebidas', 'Drinks'),
    icon: '🥤',
    products: [
      {
        name: t('Refresco', 'Soft drink'),
        description: t('Lata de 33 cl.', '33 cl can.'),
        priceCents: 220,
        image: 'soda',
        tags: ['vegan'],
        optionGroups: [sodaFlavour],
      },
      { name: t('Agua', 'Water'), priceCents: 150, image: 'water', tags: ['vegan'] },
      {
        name: t('Cerveza', 'Beer'),
        description: t('Botellín de 33 cl.', '33 cl bottle.'),
        priceCents: 280,
        image: 'beer',
        allergens: ['gluten'],
      },
      {
        name: t('Ayran', 'Ayran'),
        description: t('Bebida de yogur salada.', 'Salted yoghurt drink.'),
        priceCents: 200,
        image: 'ayran',
        allergens: ['milk'],
        tags: ['vegetarian'],
      },
    ],
  },
  {
    name: t('Postres', 'Desserts'),
    icon: '🍰',
    products: [
      {
        name: t('Baklava', 'Baklava'),
        description: t('Hojaldre con pistacho y miel.', 'Filo pastry with pistachio and honey.'),
        priceCents: 350,
        image: 'baklava',
        allergens: ['gluten', 'nuts', 'milk'],
        tags: ['vegetarian'],
      },
      {
        name: t('Helado', 'Ice cream'),
        description: t('Tarrina de dos bolas.', 'Two-scoop tub.'),
        priceCents: 300,
        image: 'ice-cream',
        allergens: ['milk'],
        tags: ['vegetarian'],
        optionGroups: [iceCreamFlavour],
      },
      {
        name: t('Brownie', 'Brownie'),
        description: t('Brownie de chocolate templado.', 'Warm chocolate brownie.'),
        priceCents: 400,
        image: 'brownie',
        allergens: ['gluten', 'eggs', 'milk', 'nuts'],
        tags: ['vegetarian'],
      },
    ],
  },
];

/**
 * Mesas de la demo con códigos fijos, para que los enlaces de la portada y los QR impresos
 * no cambien cada vez que se reinicia la demo. Las mesas creadas desde el admin
 * reciben un código aleatorio.
 */
export const DEMO_TABLES = Array.from({ length: 12 }, (_, i) => ({
  number: i + 1,
  code: `demo-mesa-${String(i + 1).padStart(2, '0')}`,
}));

export const DEMO_SETTINGS = {
  venueName: 'Comanda Burger & Kebab',
  primaryColor: '#c2410c',
  currency: 'EUR',
  timezone: 'Europe/Madrid',
  defaultLocale: 'es' as const,
  acceptingOrders: true,
  serviceTypes: ['dine_in' as const, 'takeaway' as const],
  reviewUrl: 'https://example.com/deja-tu-resena',
  kiosk: { idleSeconds: 60, warningSeconds: 15 },
  kitchen: { lateAfterMinutes: 10 },
};

/** Personal de la demo. Las contraseñas salen de la configuración (.env.example). */
export const DEMO_USERS = [
  { email: 'admin@comanda.demo', role: 'admin' },
  { email: 'cocina@comanda.demo', role: 'kitchen' },
] as const;

interface DemoOrder {
  /** Sin mesa, el pedido es del tótem y para llevar. */
  table?: number;
  status: OrderStatus;
  minutesAgo: number;
  items: [name: string, quantity: number][];
}

/**
 * Pedidos de ejemplo, para que la cocina, la pantalla de retiro y el panel no arranquen vacíos.
 * Cada línea es [producto, cantidad]; las opciones obligatorias se completan solas.
 */
export const DEMO_ORDERS: DemoOrder[] = [
  {
    table: 3,
    status: 'completed',
    minutesAgo: 95,
    items: [
      ['Clásica', 2],
      ['Agua', 2],
    ],
  },
  { status: 'completed', minutesAgo: 70, items: [['Dürüm', 1]] },
  { table: 8, status: 'cancelled', minutesAgo: 52, items: [['Margarita', 1]] },
  {
    table: 1,
    status: 'completed',
    minutesAgo: 40,
    items: [
      ['Plato kebab', 2],
      ['Brownie', 1],
    ],
  },
  {
    status: 'ready',
    minutesAgo: 14,
    items: [
      ['Doble cheese', 1],
      ['Agua', 1],
    ],
  },
  {
    table: 5,
    status: 'preparing',
    minutesAgo: 12,
    items: [
      ['Margarita', 1],
      ['Clásica', 1],
    ],
  },
  { status: 'preparing', minutesAgo: 6, items: [['Kebab en pan de pita', 2]] },
  {
    table: 11,
    status: 'received',
    minutesAgo: 2,
    items: [
      ['Veggie', 1],
      ['Dürüm', 1],
    ],
  },
];
