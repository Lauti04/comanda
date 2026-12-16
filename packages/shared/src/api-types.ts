import type {
  Allergen,
  Locale,
  OrderChannel,
  ProductTag,
  ServiceType,
  UserRole,
} from './constants.js';
import type { LocalizedText } from './i18n.js';
import type { OrderStatus } from './order-status.js';
import type { PricingProduct } from './pricing.js';
import type { DayStats } from './stats.js';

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
  /** Solo en la demo pública: cada cuánto se restablecen los datos. */
  demo?: { resetMinutes: number };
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

export interface OrderLineDto {
  productId: string;
  name: LocalizedText;
  quantity: number;
  unitPriceCents: number;
  selections: { groupName: LocalizedText; optionName: LocalizedText; priceDeltaCents: number }[];
  lineTotalCents: number;
}

export interface OrderDto {
  id: string;
  /** Número de retiro del día (1, 2, 3…). Se muestra con formatOrderNumber. */
  number: number;
  businessDate: string;
  channel: OrderChannel;
  serviceType: ServiceType;
  tableNumber?: number;
  items: OrderLineDto[];
  totalCents: number;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string }[];
  createdAt: string;
  updatedAt: string;
}

/** Respuesta al crear un pedido: el token permite seguirlo sin login. */
export interface CreateOrderResponse {
  order: OrderDto;
  trackingToken: string;
}

/** Lo que muestra la pantalla de retiro: solo números, nada más. */
export interface BoardResponse {
  preparing: number[];
  ready: number[];
}

/** Evento público (pantalla de retiro y seguimiento): sin contenido del pedido. */
export interface PublicOrderEvent {
  type: 'order.created' | 'order.updated';
  id: string;
  number: number;
  status: OrderStatus;
}

/** Usuario con sesión iniciada (personal del local). */
export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
}

/** Pedidos en curso para la cocina, con el umbral para marcarlos como demorados. */
export interface ActiveOrdersResponse {
  orders: OrderDto[];
  lateAfterMinutes: number;
}

/** Evento para el personal: lleva el pedido completo. */
export interface StaffOrderEvent {
  type: 'order.created' | 'order.updated';
  order: OrderDto;
}

/** Carta para el panel: incluye categorías vacías o desactivadas. */
export interface AdminMenuResponse {
  categories: (MenuCategory & { active: boolean })[];
}

export interface AdminTable {
  id: string;
  number: number;
  /** Código aleatorio que va en el QR. */
  code: string;
  active: boolean;
}

/** Respuesta al subir una imagen: su dirección, lista para usar en un producto. */
export interface UploadedImage {
  url: string;
}

/** Pedidos de un día del local, del más nuevo al más viejo, con su resumen. */
export interface AdminOrdersResponse {
  date: string;
  orders: OrderDto[];
  stats: DayStats;
}
