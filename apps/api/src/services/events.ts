import { EventEmitter } from 'node:events';
import type { OrderDto } from '@comanda/shared';

export interface OrderEvent {
  type: 'order.created' | 'order.updated';
  order: OrderDto;
}

/**
 * Bus de eventos en memoria. Cuando se crea o cambia un pedido, se avisa a todas las
 * conexiones SSE abiertas (cocina, pantalla de retiro, seguimiento).
 *
 * Límite conocido: funciona con una sola instancia de la API. Con varias haría falta
 * un bus compartido, por ejemplo Redis pub/sub (queda en las decisiones técnicas).
 */
const emitter = new EventEmitter();
emitter.setMaxListeners(0); // Una conexión SSE = un listener; no hay un máximo razonable.

export const orderEvents = {
  emit(event: OrderEvent): void {
    emitter.emit('order', event);
  },
  /** Se suscribe y devuelve la función para desuscribirse. */
  subscribe(listener: (event: OrderEvent) => void): () => void {
    emitter.on('order', listener);
    return () => emitter.off('order', listener);
  },
  listenerCount(): number {
    return emitter.listenerCount('order');
  },
};
