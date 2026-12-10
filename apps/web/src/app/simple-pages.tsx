import type { TFunction } from 'i18next';
import { Construction, Home } from 'lucide-react';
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

/** Pantalla provisional para las rutas que se construyen en los próximos pasos. */
export function ComingSoonPage({ title }: { title: (t: TFunction) => string }) {
  const { t } = useTranslation();
  return (
    <Centered>
      <Construction aria-hidden className="mx-auto size-10 text-brand" />
      <h1 className="mt-4 text-2xl font-bold">{title(t)}</h1>
      <p className="mt-2 text-stone-600">{t('common.comingSoon')}</p>
      <ButtonLink to="/" variant="secondary" className="mt-6">
        <Home aria-hidden className="size-4" />
        {t('common.goHome')}
      </ButtonLink>
    </Centered>
  );
}

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <Centered>
      <p className="text-6xl font-black text-brand">404</p>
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
