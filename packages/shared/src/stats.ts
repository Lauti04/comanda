import type { OrderDto } from './api-types.js';
import type { LocalizedText } from './i18n.js';

export interface DayStats {
  /** Pedidos sin contar los cancelados. */
  orders: number;
  cancelled: number;
  revenueCents: number;
  averageTicketCents: number;
  topProducts: { productId: string; name: LocalizedText; quantity: number }[];
}

/** Resumen del día. Los pedidos cancelados no suman facturación ni productos vendidos. */
export function summarizeDay(
  orders: Pick<OrderDto, 'status' | 'totalCents' | 'items'>[],
  topCount = 5,
): DayStats {
  const valid = orders.filter((o) => o.status !== 'cancelled');
  const revenueCents = valid.reduce((sum, o) => sum + o.totalCents, 0);

  const products = new Map<string, DayStats['topProducts'][number]>();
  for (const item of valid.flatMap((o) => o.items)) {
    const previous = products.get(item.productId);
    products.set(item.productId, {
      productId: item.productId,
      name: item.name,
      quantity: (previous?.quantity ?? 0) + item.quantity,
    });
  }

  return {
    orders: valid.length,
    cancelled: orders.length - valid.length,
    revenueCents,
    averageTicketCents: valid.length > 0 ? Math.round(revenueCents / valid.length) : 0,
    topProducts: [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, topCount),
  };
}
