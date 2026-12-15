import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { ButtonLink } from '../components/ui/button';
import { FullPageError } from '../components/ui/full-page-state';

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="max-w-sm">{children}</div>
    </main>
  );
}

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <Centered>
      <p className="text-6xl font-black text-brand-ink">404</p>
      <h1 className="mt-4 text-2xl font-bold">{t('notFound.title')}</h1>
      <p className="mt-2 text-stone-600">{t('errors.notFound')}</p>
      <ButtonLink to="/" className="mt-6">
        {t('common.goHome')}
      </ButtonLink>
    </Centered>
  );
}

/** Si una pantalla explota al renderizar, se muestra esto en vez de una página en blanco. */
export function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  return <FullPageError error={error} onRetry={() => window.location.reload()} />;
}
