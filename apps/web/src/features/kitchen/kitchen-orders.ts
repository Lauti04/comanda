import {
  isActiveStatus,
  type ActiveOrdersResponse,
  type OrderDto,
  type OrderStatus,
} from '@comanda/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { queryKeys } from '../../lib/queries';

/**
 * Aplica un pedido nuevo o cambiado a la lista de la cocina: lo agrega, lo reemplaza
 * o lo saca si ya terminó. Siempre queda ordenada del más antiguo al más nuevo.
 */
export function mergeOrder(orders: OrderDto[], order: OrderDto): OrderDto[] {
  const current = orders.find((o) => o.id === order.id);
  // Un evento puede llegar más tarde que la respuesta de la API: gana siempre lo más reciente.
  if (current && current.updatedAt > order.updatedAt) return orders;
  const others = orders.filter((o) => o.id !== order.id);
  if (!isActiveStatus(order.status)) return others;
  return [...others, order].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Minutos enteros desde que se hizo el pedido. */
export function elapsedMinutes(createdAt: string, now: number): number {
  return Math.max(0, Math.floor((now - Date.parse(createdAt)) / 60_000));
}

/** Aplica un pedido a la caché, para que la pantalla cambie al instante. */
export function useMergeOrder() {
  const queryClient = useQueryClient();
  return (order: OrderDto) =>
    queryClient.setQueryData<ActiveOrdersResponse>(
      queryKeys.activeOrders,
      (data) => data && { ...data, orders: mergeOrder(data.orders, order) },
    );
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  const merge = useMergeOrder();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      apiFetch<OrderDto>(`/api/staff/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: merge,
    // Si otra persona ya lo había movido, se recarga la lista con el estado real.
    onError: () => queryClient.invalidateQueries({ queryKey: queryKeys.activeOrders }),
  });
}
