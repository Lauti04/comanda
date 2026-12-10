export const ORDER_STATUSES = ['received', 'preparing', 'ready', 'completed', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Estados en los que el pedido todavía está "vivo" en cocina o en la pantalla de retiro. */
export const ACTIVE_ORDER_STATUSES = [
  'received',
  'preparing',
  'ready',
] as const satisfies readonly OrderStatus[];

/**
 * Transiciones permitidas. Además del camino normal, la cocina puede volver
 * un paso atrás para corregir un toque por error, y cancelar mientras el pedido esté activo.
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  received: ['preparing', 'cancelled'],
  preparing: ['ready', 'received', 'cancelled'],
  ready: ['completed', 'preparing', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[from].includes(to);
}

/** El siguiente estado del camino normal, o null si el pedido ya terminó. */
export function nextStatus(status: OrderStatus): OrderStatus | null {
  const next: Partial<Record<OrderStatus, OrderStatus>> = {
    received: 'preparing',
    preparing: 'ready',
    ready: 'completed',
  };
  return next[status] ?? null;
}

export function isActiveStatus(status: OrderStatus): boolean {
  return (ACTIVE_ORDER_STATUSES as readonly OrderStatus[]).includes(status);
}

/** Número de retiro tal como se muestra en pantallas y tickets: 42 → "042". */
export function formatOrderNumber(number: number): string {
  return String(number).padStart(3, '0');
}
