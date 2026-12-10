import type { CreateOrderInput, CreateOrderResponse } from '@comanda/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiFetch, ApiError } from '../../lib/api';
import { queryKeys } from '../../lib/queries';

/**
 * Envía el pedido con una Idempotency-Key: si el cliente toca dos veces o la red reintenta,
 * el servidor devuelve el mismo pedido en lugar de crear otro.
 * La clave se renueva después de un envío exitoso.
 */
export function usePlaceOrder() {
  const queryClient = useQueryClient();
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  return useMutation({
    mutationFn: (input: CreateOrderInput) =>
      apiFetch<CreateOrderResponse>('/api/orders', {
        method: 'POST',
        body: JSON.stringify(input),
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    onSuccess: () => setIdempotencyKey(crypto.randomUUID()),
    onError: (error) => {
      // Si algo de la carta cambió (agotado, precio, opción), se recarga para que el
      // carrito marque qué líneas ya no se pueden pedir.
      if (error instanceof ApiError && error.code === 'INVALID_ITEM') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.menu });
      }
      if (error instanceof ApiError && error.code === 'ORDERS_CLOSED') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.settings });
      }
    },
  });
}

const KNOWN_ERRORS = [
  'INVALID_ITEM',
  'ORDERS_CLOSED',
  'TOO_MANY_REQUESTS',
  'TABLE_NOT_FOUND',
] as const;
type KnownError = (typeof KNOWN_ERRORS)[number];

/** Código de error que tiene un mensaje propio para el cliente, o null para el genérico. */
export function checkoutErrorCode(error: unknown): KnownError | 'network' | 'generic' {
  if (!(error instanceof ApiError)) return 'generic';
  if (error.code === 'NETWORK_ERROR') return 'network';
  return (KNOWN_ERRORS as readonly string[]).includes(error.code)
    ? (error.code as KnownError)
    : 'generic';
}
