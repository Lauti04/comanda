/** Idiomas soportados por la interfaz y por el contenido de la carta. */
export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** Los 14 alérgenos de declaración obligatoria en la UE (Reglamento 1169/2011). */
export const ALLERGENS = [
  'gluten',
  'crustaceans',
  'eggs',
  'fish',
  'peanuts',
  'soybeans',
  'milk',
  'nuts',
  'celery',
  'mustard',
  'sesame',
  'sulphites',
  'lupin',
  'molluscs',
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const PRODUCT_TAGS = ['vegan', 'vegetarian', 'spicy', 'new'] as const;
export type ProductTag = (typeof PRODUCT_TAGS)[number];

/** Por dónde entró el pedido. */
export const ORDER_CHANNELS = ['qr', 'kiosk'] as const;
export type OrderChannel = (typeof ORDER_CHANNELS)[number];

export const SERVICE_TYPES = ['dine_in', 'takeaway'] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const USER_ROLES = ['admin', 'kitchen'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Límites compartidos entre la validación del front y la del back. */
export const LIMITS = {
  maxItemsPerOrder: 30,
  maxQuantityPerItem: 20,
  maxOptionGroupsPerProduct: 10,
  maxOptionsPerGroup: 30,
  maxPriceCents: 100_000,
} as const;
