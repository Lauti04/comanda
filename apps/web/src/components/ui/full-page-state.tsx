import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../lib/api';
import { Button } from './button';
import { Spinner } from './spinner';

export function FullPageLoader() {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-dvh place-items-center">
      <Spinner label={t('common.loading')} />
    </div>
  );
}

/** Pantalla de error con reintento. Distingue "sin conexión" del resto de errores. */
export function FullPageError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  const isNetwork = error instanceof ApiError && error.code === 'NETWORK_ERROR';

  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <div role="alert" className="max-w-sm text-center">
        <TriangleAlert aria-hidden className="mx-auto size-10 text-amber-500" />
        <p className="mt-4 text-lg font-medium">
          {isNetwork ? t('errors.network') : t('errors.generic')}
        </p>
        {onRetry && (
          <Button className="mt-6" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        )}
      </div>
    </div>
  );
}
