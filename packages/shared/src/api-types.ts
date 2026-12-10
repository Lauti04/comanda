import type { Allergen, Locale, ProductTag, ServiceType } from './constants.js';
import type { LocalizedText } from './i18n.js';
import type { PricingProduct } from './pricing.js';

/**
 * Formas de las respuestas de la API. Son tipos (no schemas) porque los genera
 * nuestro propio servidor: el front confía en ellos y TypeScript avisa si cambian.
 */

export interface PublicSettings {
  venueName: string;
  logoUrl?: string;
  primaryColor: string;
  currency: string;
  defaultLocale: Locale;
  locales: Locale[];
  acceptingOrders: boolean;
  serviceTypes: ServiceType[];
  reviewUrl?: string;
  kiosk: { idleSeconds: number; warningSeconds: number };
}

/** Un producto de la carta. Sirve directamente como entrada de priceOrderItem. */
export interface MenuProduct extends PricingProduct {
  categoryId: string;
  description?: LocalizedText;
  imageUrl?: string;
  allergens: Allergen[];
  tags: ProductTag[];
}

export interface MenuCategory {
  id: string;
  name: LocalizedText;
  icon?: string;
  products: MenuProduct[];
}

export interface MenuResponse {
  categories: MenuCategory[];
}

export interface TableInfo {
  number: number;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}
