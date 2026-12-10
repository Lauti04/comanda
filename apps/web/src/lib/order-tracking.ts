/**
 * Pedidos hechos desde este dispositivo, para poder seguirlos sin login.
 * Se guarda el token de seguimiento junto al id; caducan a las 12 horas.
 *
 * Va en localStorage (y no en sessionStorage) porque el pedido por QR se hace desde el
 * celular del propio cliente: si cierra la pestaña, tiene que poder volver a su pedido.
 */
const KEY = 'comanda.orders';
const TTL_MS = 12 * 60 * 60 * 1000;
const MAX_ORDERS = 10;

export interface TrackedOrder {
  id: string;
  token: string;
  /** Mesa desde la que se pidió, para el botón "Pedir algo más". */
  tableCode?: string;
  savedAt: number;
}

function readAll(now = Date.now()): TrackedOrder[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed)
      ? (parsed as TrackedOrder[]).filter((o) => now - o.savedAt < TTL_MS)
      : [];
  } catch {
    return [];
  }
}

export function saveTrackedOrder(order: Omit<TrackedOrder, 'savedAt'>): void {
  const others = readAll().filter((o) => o.id !== order.id);
  const next = [{ ...order, savedAt: Date.now() }, ...others].slice(0, MAX_ORDERS);
  localStorage.setItem(KEY, JSON.stringify(next));
}

export function getTrackedOrder(id: string): TrackedOrder | undefined {
  return readAll().find((o) => o.id === id);
}
