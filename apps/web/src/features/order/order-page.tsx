import { formatOrderNumber, localize, type OrderStatus } from '@comanda/shared';
import { useQueryClient } from '@tanstack/react-query';
import { CircleX, PartyPopper, Radio, ReceiptText, Star } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { useAppSettings } from '../../app/use-app-settings';
import { LanguageSwitcher } from '../../components/language-switcher';
import { ButtonLink } from '../../components/ui/button';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { VenueBrand } from '../../components/venue-brand';
import { useLocale } from '../../i18n';
import { ApiError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { useFormatPrice } from '../../lib/format';
import { getTrackedOrder } from '../../lib/order-tracking';
import { queryKeys, useTrackedOrderQuery } from '../../lib/queries';
import { usePublicOrderEvents } from '../../lib/use-order-events';
import { OrderProgress } from './order-progress';

function NotFound() {
  const { t } = useTranslation();
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="max-w-sm">
        <ReceiptText aria-hidden className="mx-auto size-12 text-stone-400" />
        <h1 className="mt-4 text-2xl font-bold">{t('order.notFoundTitle')}</h1>
        <p className="mt-2 text-stone-600">{t('order.notFoundText')}</p>
        <ButtonLink to="/" variant="secondary" className="mt-6">
          {t('common.goHome')}
        </ButtonLink>
      </div>
    </main>
  );
}

/** Seguimiento en vivo del pedido: número grande, estado y detalle. */
export function OrderPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const settings = useAppSettings();
  const formatPrice = useFormatPrice();
  const queryClient = useQueryClient();
  const { id = '' } = useParams();
  const tracked = getTrackedOrder(id);
  const order = useTrackedOrderQuery(id, tracked?.token);

  // Cuando la cocina cambia el estado, el servidor avisa y se recarga el pedido al instante.
  const refresh = () => void queryClient.invalidateQueries({ queryKey: queryKeys.order(id) });
  usePublicOrderEvents((event) => {
    if (event.id === id) refresh();
  }, refresh);

  const status = order.data?.status;
  const number = order.data ? formatOrderNumber(order.data.number) : '';
  usePageAttention(status, number);

  if (!tracked) return <NotFound />;
  if (order.isPending) return <FullPageLoader />;
  if (order.isError) {
    if (order.error instanceof ApiError && order.error.status === 404) return <NotFound />;
    return <FullPageError error={order.error} onRetry={() => void order.refetch()} />;
  }

  const data = order.data;
  const message =
    data.status === 'ready'
      ? t(`order.message.ready_${data.serviceType}`)
      : t(`order.message.${data.status}`);
  const finished = data.status === 'completed' || data.status === 'cancelled';

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
        <VenueBrand settings={settings} />
        <LanguageSwitcher />
      </header>

      <main className="mx-auto max-w-xl space-y-4 px-4 pb-12">
        <section
          aria-live="polite"
          className={cn(
            'rounded-3xl p-6 text-center shadow-sm ring-1 transition-colors sm:p-8',
            data.status === 'ready' ? 'bg-emerald-50 ring-emerald-200' : 'bg-white ring-stone-200',
            data.status === 'cancelled' && 'bg-red-50 ring-red-200',
          )}
        >
          <p className="text-sm font-semibold tracking-wide text-stone-500 uppercase">
            {t('order.yourNumber')}
          </p>
          <p className="mt-1 text-7xl font-black tracking-tight text-brand-ink tabular-nums sm:text-8xl">
            {number}
          </p>
          {data.tableNumber && (
            <p className="mt-1 font-semibold text-stone-600">
              {t('menu.table', { number: data.tableNumber })}
            </p>
          )}

          <p className="mt-6 flex items-center justify-center gap-2 text-xl font-bold text-balance">
            {data.status === 'ready' && (
              <PartyPopper aria-hidden className="size-6 text-emerald-600" />
            )}
            {data.status === 'cancelled' && <CircleX aria-hidden className="size-6 text-red-600" />}
            {message}
          </p>

          {data.status !== 'cancelled' && (
            <div className="mt-6">
              <OrderProgress status={data.status} />
            </div>
          )}

          {!finished && (
            <p className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
              <Radio aria-hidden className="size-3.5 animate-pulse text-emerald-600" />
              {t('order.live')}
            </p>
          )}
        </section>

        {settings.reviewUrl && (data.status === 'ready' || data.status === 'completed') && (
          <a
            href={settings.reviewUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-3xl bg-white p-4 font-semibold shadow-sm ring-1 ring-stone-200 hover:ring-brand-muted"
          >
            <Star aria-hidden className="size-5 text-amber-500" />
            {t('order.review')}
          </a>
        )}

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
          <h2 className="font-bold">{t('order.details')}</h2>
          <ul className="mt-3 divide-y divide-stone-100">
            {data.items.map((item, index) => (
              <li key={index} className="flex justify-between gap-4 py-3">
                <div>
                  <p className="font-medium">
                    <span className="text-brand-ink tabular-nums">{item.quantity}×</span>{' '}
                    {localize(item.name, locale)}
                  </p>
                  {item.selections.length > 0 && (
                    <p className="text-sm text-stone-500">
                      {item.selections.map((s) => localize(s.optionName, locale)).join(', ')}
                    </p>
                  )}
                </div>
                <p className="tabular-nums">{formatPrice(item.lineTotalCents)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex justify-between border-t border-stone-200 pt-3 text-lg font-black">
            <span>{t('cart.total')}</span>
            <span className="tabular-nums">{formatPrice(data.totalCents)}</span>
          </p>
        </section>

        {tracked.tableCode && (
          <ButtonLink to={`/t/${tracked.tableCode}`} variant="secondary" size="lg" block>
            {t('order.orderMore')}
          </ButtonLink>
        )}
      </main>
    </div>
  );
}

/**
 * Cuando el pedido pasa a "listo": vibra el celular (si el navegador lo permite)
 * y cambia el título de la pestaña, por si el cliente está mirando otra cosa.
 */
function usePageAttention(status: OrderStatus | undefined, number: string) {
  const { t } = useTranslation();
  const previous = useRef(status);
  const { venueName } = useAppSettings();

  useEffect(() => {
    if (status === 'ready' && previous.current && previous.current !== 'ready') {
      navigator.vibrate?.([200, 100, 200]);
    }
    previous.current = status;
    document.title = status === 'ready' ? `✅ ${t('order.readyTitle', { number })}` : venueName;
  }, [status, number, t, venueName]);
}
