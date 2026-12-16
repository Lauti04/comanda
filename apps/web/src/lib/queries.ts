import type {
  ActiveOrdersResponse,
  BoardResponse,
  MenuResponse,
  OrderDto,
  PublicSettings,
  TableInfo,
} from '@comanda/shared';
import { MutationCache, QueryCache, QueryClient, useQuery } from '@tanstack/react-query';
import { ApiError, apiFetch } from './api';

export function createQueryClient() {
  // Si la sesión venció, cualquier respuesta 401 la da por cerrada y la ruta protegida
  // lleva al login. (Un login fallido usa otro código y no pasa por acá.)
  const onError = (error: unknown) => {
    if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
      client.setQueryData(queryKeys.session, null);
    }
  };
  const client = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Sin conexión igual se intenta: el service worker puede responder con la carta guardada.
        networkMode: 'offlineFirst',
        // Un 404 no se arregla reintentando; un corte de red sí.
        retry: (failureCount, error) =>
          failureCount < 2 &&
          !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
      // Por defecto, sin conexión un envío queda en espera y sale solo más tarde. Un pedido
      // no puede llegar a cocina media hora después: tiene que fallar y avisar en el momento.
      mutations: { networkMode: 'always' },
    },
  });
  return client;
}

/** Claves de caché centralizadas: así invalidar desde otros lados no depende de strings sueltos. */
export const queryKeys = {
  settings: ['settings'] as const,
  menu: ['menu'] as const,
  table: (code: string) => ['table', code] as const,
  order: (id: string) => ['order', id] as const,
  board: ['board'] as const,
  session: ['session'] as const,
  activeOrders: ['staff', 'orders', 'active'] as const,
  adminMenu: ['admin', 'menu'] as const,
  adminTables: ['admin', 'tables'] as const,
  adminSettings: ['admin', 'settings'] as const,
  adminUsers: ['admin', 'users'] as const,
  adminOrders: ['admin', 'orders'] as const,
};

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: () => apiFetch<PublicSettings>('/api/public/settings'),
    staleTime: 5 * 60_000,
  });
}

export function useMenu() {
  return useQuery({
    queryKey: queryKeys.menu,
    queryFn: () => apiFetch<MenuResponse>('/api/public/menu'),
  });
}

export function useTable(code: string) {
  return useQuery({
    queryKey: queryKeys.table(code),
    queryFn: () => apiFetch<TableInfo>(`/api/public/tables/${encodeURIComponent(code)}`),
    staleTime: Infinity,
  });
}

/** Pedido propio, con el token de seguimiento. Se refresca cada 30 s por si se pierde un evento. */
export function useTrackedOrderQuery(id: string, token: string | undefined) {
  return useQuery({
    queryKey: queryKeys.order(id),
    queryFn: () =>
      apiFetch<OrderDto>(`/api/orders/${encodeURIComponent(id)}`, {
        headers: { 'X-Order-Token': token ?? '' },
      }),
    enabled: Boolean(token),
    refetchInterval: 30_000,
  });
}

/** Pedidos en curso para la cocina. Los eventos en vivo lo actualizan; cada 30 s se refresca igual. */
export function useActiveOrders() {
  return useQuery({
    queryKey: queryKeys.activeOrders,
    queryFn: () => apiFetch<ActiveOrdersResponse>('/api/staff/orders/active'),
    refetchInterval: 30_000,
  });
}

/** Números en preparación y listos, para la pantalla de retiro. */
export function useBoard() {
  return useQuery({
    queryKey: queryKeys.board,
    queryFn: () => apiFetch<BoardResponse>('/api/public/board'),
    refetchInterval: 30_000,
  });
}
