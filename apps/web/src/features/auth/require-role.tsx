import type { UserRole } from '@comanda/shared';
import { ShieldX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';
import { Button } from '../../components/ui/button';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { useLogout, useSession } from './session';

/**
 * Protege las rutas del personal. Es solo comodidad para el usuario:
 * la seguridad real está en la API, que valida la sesión y el rol en cada request.
 */
export function RequireRole({ roles }: { roles: readonly UserRole[] }) {
  const { t } = useTranslation();
  const session = useSession();
  const logout = useLogout();
  const location = useLocation();

  if (session.isPending) return <FullPageLoader />;
  if (session.isError) {
    return <FullPageError error={session.error} onRetry={() => void session.refetch()} />;
  }
  if (!session.data) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!roles.includes(session.data.role)) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="max-w-sm">
          <ShieldX aria-hidden className="mx-auto size-12 text-stone-400" />
          <h1 className="mt-4 text-2xl font-bold">{t('auth.forbiddenTitle')}</h1>
          <p className="mt-2 text-stone-600">{t('auth.forbiddenText')}</p>
          <Button className="mt-6" disabled={logout.isPending} onClick={() => logout.mutate()}>
            {t('auth.logout')}
          </Button>
        </div>
      </main>
    );
  }
  return <Outlet />;
}
