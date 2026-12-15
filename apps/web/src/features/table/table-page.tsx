import { QrCode } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ButtonLink } from '../../components/ui/button';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { ApiError } from '../../lib/api';
import { saveTrackedOrder } from '../../lib/order-tracking';
import { useTable } from '../../lib/queries';
import { MenuScreen } from '../menu/menu-screen';

/** Pantalla del QR: valida la mesa y muestra la carta con el número de mesa en la cabecera. */
export function TablePage() {
  const { t } = useTranslation();
  const { code = '' } = useParams();
  const table = useTable(code);
  const navigate = useNavigate();

  if (table.isPending) return <FullPageLoader />;
  if (table.isError) {
    const isInvalidTable =
      table.error instanceof ApiError && (table.error.status === 404 || table.error.status === 400);
    if (!isInvalidTable) {
      return <FullPageError error={table.error} onRetry={() => void table.refetch()} />;
    }
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="max-w-sm">
          <QrCode aria-hidden className="mx-auto size-12 text-stone-400" />
          <h1 className="mt-4 text-2xl font-bold">{t('table.notFoundTitle')}</h1>
          <p className="mt-2 text-stone-600">{t('table.notFoundText')}</p>
          <ButtonLink to="/" variant="secondary" className="mt-6">
            {t('common.goHome')}
          </ButtonLink>
        </div>
      </main>
    );
  }

  const tableLabel = t('menu.table', { number: table.data.number });

  return (
    <MenuScreen
      scope={`table:${code}`}
      headerExtra={
        <span className="shrink-0 rounded-full bg-brand-soft px-3 py-1 text-sm font-bold text-brand-ink">
          {tableLabel}
        </span>
      }
      checkout={{
        contextLabel: tableLabel,
        toOrder: (items) => ({ channel: 'qr', serviceType: 'dine_in', tableCode: code, items }),
        onPlaced: ({ order, trackingToken }) => {
          saveTrackedOrder({ id: order.id, token: trackingToken, tableCode: code });
          navigate(`/order/${order.id}`);
        },
      }}
    />
  );
}
