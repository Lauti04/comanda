import type { PublicOrderEvent } from '@comanda/shared';
import { useEffect, useRef } from 'react';

/**
 * Escucha los eventos públicos de pedidos (número y estado) por Server-Sent Events.
 * EventSource se reconecta solo si se corta la conexión.
 */
export function usePublicOrderEvents(onEvent: (event: PublicOrderEvent) => void): void {
  // La referencia evita reabrir la conexión cada vez que cambia el callback.
  const handler = useRef(onEvent);
  useEffect(() => {
    handler.current = onEvent;
  });

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource('/api/events/public');
    const listener = (e: MessageEvent<string>) => {
      handler.current(JSON.parse(e.data) as PublicOrderEvent);
    };
    source.addEventListener('order.created', listener);
    source.addEventListener('order.updated', listener);
    return () => source.close();
  }, []);
}
