import type { LoginInput, SessionUser, UserRole } from '@comanda/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiFetch } from '../../lib/api';
import { queryKeys } from '../../lib/queries';

/**
 * Sesión del personal. El token vive en una cookie httpOnly que este código no puede leer,
 * así que para saber quién está conectado se le pregunta a la API. `null` = sin sesión.
 */
export function useSession() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: async (): Promise<SessionUser | null> => {
      try {
        return (await apiFetch<{ user: SessionUser }>('/api/auth/me')).user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 5 * 60_000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) =>
      apiFetch<{ user: SessionUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: ({ user }) => queryClient.setQueryData(queryKeys.session, user),
  });
}

/** Entrada a la demo pública: se elige un rol, sin contraseña. */
export function useDemoLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (role: UserRole) =>
      apiFetch<{ user: SessionUser }>('/api/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ role }),
      }),
    onSuccess: ({ user }) => queryClient.setQueryData(queryKeys.session, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<null>('/api/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.session, null);
      // Los datos del personal no quedan en memoria para quien use el dispositivo después.
      queryClient.removeQueries({ queryKey: ['staff'] });
      queryClient.removeQueries({ queryKey: ['admin'] });
    },
  });
}

export const homeForRole = (role: UserRole) => (role === 'admin' ? '/admin' : '/kitchen');
