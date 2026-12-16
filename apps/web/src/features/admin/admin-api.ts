import type {
  AdminMenuResponse,
  AdminOrdersResponse,
  AdminTable,
  SessionUser,
  SettingsInput,
} from '@comanda/shared';
import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { queryKeys } from '../../lib/queries';

export function useAdminMenu() {
  return useQuery({
    queryKey: queryKeys.adminMenu,
    queryFn: () => apiFetch<AdminMenuResponse>('/api/admin/menu'),
  });
}

export function useAdminTables() {
  return useQuery({
    queryKey: queryKeys.adminTables,
    queryFn: () => apiFetch<AdminTable[]>('/api/admin/tables'),
  });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: queryKeys.adminSettings,
    queryFn: () => apiFetch<SettingsInput>('/api/admin/settings'),
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: queryKeys.adminUsers,
    queryFn: () => apiFetch<SessionUser[]>('/api/admin/users'),
  });
}

/** Pedidos de un día. Sin fecha, la API usa "hoy" según la zona horaria del local. */
export function useAdminOrders(date: string | undefined) {
  return useQuery({
    queryKey: [...queryKeys.adminOrders, date ?? 'today'],
    queryFn: () => apiFetch<AdminOrdersResponse>(`/api/admin/orders${date ? `?date=${date}` : ''}`),
    placeholderData: (previous) => previous,
  });
}

interface AdminRequest {
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
}

/** Guarda un cambio del panel y recarga los datos que dependen de él. */
function useAdminMutation(invalidates: readonly QueryKey[]) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ method, path, body }: AdminRequest) =>
      apiFetch<unknown>(`/api/admin${path}`, {
        method,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    onSettled: () =>
      Promise.all(invalidates.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  });
}

export const useMenuMutation = () => useAdminMutation([queryKeys.adminMenu, queryKeys.menu]);
export const useTableMutation = () => useAdminMutation([queryKeys.adminTables, ['table']]);
export const useUserMutation = () => useAdminMutation([queryKeys.adminUsers]);
export const useSettingsMutation = () =>
  useAdminMutation([queryKeys.adminSettings, queryKeys.settings]);
