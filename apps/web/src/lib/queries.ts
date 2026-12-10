import type { MenuResponse, PublicSettings, TableInfo } from '@comanda/shared';
import { QueryClient, useQuery } from '@tanstack/react-query';
import { ApiError, apiFetch } from './api';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Un 404 no se arregla reintentando; un corte de red sí.
        retry: (failureCount, error) =>
          failureCount < 2 &&
          !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  });
}

/** Claves de caché centralizadas: así invalidar desde otros lados no depende de strings sueltos. */
export const queryKeys = {
  settings: ['settings'] as const,
  menu: ['menu'] as const,
  table: (code: string) => ['table', code] as const,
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
