import type { PublicOrderEvent, StaffOrderEvent } from '@comanda/shared';
import { useEffect, useRef, useState } from 'react';

/**
 * Escucha eventos de pedidos por Server-Sent Events y devuelve si la conexión está activa.
 * EventSource se reconecta solo si se corta; al volver se llama a onReconnect, porque
 * los eventos que pasaron durante el corte se perdieron.
 */
function useOrderEvents<T>(
  url: string,
  onEvent: (event: T) => void,
  onReconnect?: () => void,
): boolean {
  const [connected, setConnected] = useState(true);
  // La referencia evita reabrir la conexión cada vez que cambian los callbacks.
  const handlers = useRef({ onEvent, onReconnect });
  useEffect(() => {
    handlers.current = { onEvent, onReconnect };
  });

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource(url);
    let dropped = false;
    const listener = (e: MessageEvent<string>) => {
      handlers.current.onEvent(JSON.parse(e.data) as T);
    };
    source.addEventListener('order.created', listener);
    source.addEventListener('order.updated', listener);
    source.addEventListener('open', () => {
      setConnected(true);
      if (dropped) handlers.current.onReconnect?.();
      dropped = false;
    });
    source.addEventListener('error', () => {
      dropped = true;
      setConnected(false);
    });
    return () => source.close();
  }, [url]);

  return connected;
}

/** Canal público: solo número y estado. */
export function usePublicOrderEvents(
  onEvent: (event: PublicOrderEvent) => void,
  onReconnect?: () => void,
): boolean {
  return useOrderEvents('/api/events/public', onEvent, onReconnect);
}

/** Canal del personal: el pedido completo. Requiere sesión. */
export function useStaffOrderEvents(
  onEvent: (event: StaffOrderEvent) => void,
  onReconnect?: () => void,
): boolean {
  return useOrderEvents('/api/events/staff', onEvent, onReconnect);
}
