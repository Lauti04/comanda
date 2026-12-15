import {
  formatOrderNumber,
  localize,
  ORDER_STATUSES,
  type OrderDto,
  type OrderStatus,
} from '@comanda/shared';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectField, TextField } from '../../components/ui/form';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { useLocale } from '../../i18n';
import { cn } from '../../lib/cn';
import { useFormatPrice } from '../../lib/format';
import { queryKeys } from '../../lib/queries';
import { useStaffOrderEvents } from '../../lib/use-order-events';
import { useAdminOrders } from './admin-api';

const STATUS_STYLES: Record<OrderStatus, string> = {
  received: 'bg-amber-100 text-amber-900',
  preparing: 'bg-sky-100 text-sky-900',
  ready: 'bg-emerald-100 text-emerald-900',
  completed: 'bg-stone-200 text-stone-800',
  cancelled: 'bg-red-100 text-red-900',
};

/** Pedidos del día con el resumen de ventas. Se actualiza en vivo. */
export function OrdersPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const formatPrice = useFormatPrice();
  const queryClient = useQueryClient();
  const [date, setDate] = useState<string>();
  const [status, setStatus] = useState<OrderStatus | 'all'>('all');
  const query = useAdminOrders(date);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: queryKeys.adminOrders });
  useStaffOrderEvents(refresh, refresh);

  if (query.isPending) return <FullPageLoader />;
  if (!query.data) {
    return <FullPageError error={query.error} onRetry={() => void query.refetch()} />;
  }

  const { orders, stats } = query.data;
  const visible = status === 'all' ? orders : orders.filter((o) => o.status === status);
  const tiles = [
    { label: t('admin.orders.revenue'), value: formatPrice(stats.revenueCents) },
    { label: t('admin.orders.orders'), value: stats.orders },
    { label: t('admin.orders.average'), value: formatPrice(stats.averageTicketCents) },
    { label: t('admin.orders.cancelled'), value: stats.cancelled },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-black tracking-tight">{t('admin.nav.orders')}</h1>
        <div className="flex flex-wrap gap-3">
          <TextField
            type="date"
            label={t('admin.orders.date')}
            value={query.data.date}
            onChange={(e) => setDate(e.target.value || undefined)}
          />
          <SelectField
            label={t('admin.orders.filter')}
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus | 'all')}
          >
            <option value="all">{t('admin.orders.all')}</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`order.status.${value}`)}
              </option>
            ))}
          </SelectField>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(({ label, value }) => (
          <div key={label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
            <dt className="text-sm font-medium text-stone-600">{label}</dt>
            <dd className="mt-1 text-2xl font-black tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {stats.topProducts.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
          <h2 className="font-bold">{t('admin.orders.top')}</h2>
          <ol className="mt-2 divide-y divide-stone-100">
            {stats.topProducts.map((product) => (
              <li key={product.productId} className="flex justify-between gap-4 py-2">
                <span>{localize(product.name, locale)}</span>
                <span className="font-semibold tabular-nums">
                  {t('admin.orders.units', { count: product.quantity })}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {visible.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-stone-300 p-10 text-center text-stone-600">
          {t('admin.orders.empty')}
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((order) => (
            <li key={order.id}>
              <OrderRow order={order} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** <details> nativo: se abre con el teclado y sin JavaScript propio. */
function OrderRow({ order }: { order: OrderDto }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const formatPrice = useFormatPrice();
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  const place = order.tableNumber
    ? t('menu.table', { number: order.tableNumber })
    : t(`kiosk.${order.serviceType}`);

  return (
    <details className="group rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
      <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
        <span className="text-xl font-black tabular-nums">{formatOrderNumber(order.number)}</span>
        <span className="text-stone-600 tabular-nums">
          {time.format(new Date(order.createdAt))}
        </span>
        <span>
          {place}{' '}
          <span className="text-sm text-stone-500">
            · {t(order.channel === 'qr' ? 'admin.orders.qr' : 'admin.orders.kiosk')}
          </span>
        </span>
        <span
          className={cn(
            'rounded-full px-3 py-1 text-sm font-semibold',
            STATUS_STYLES[order.status],
          )}
        >
          {t(`order.status.${order.status}`)}
        </span>
        <span className="ml-auto font-bold tabular-nums">{formatPrice(order.totalCents)}</span>
        <ChevronDown
          aria-hidden
          className="size-5 text-stone-500 transition-transform group-open:rotate-180"
        />
      </summary>
      <ul className="divide-y divide-stone-100 border-t border-stone-200 px-4">
        {order.items.map((item, index) => (
          <li key={index} className="flex justify-between gap-4 py-3">
            <div>
              <p className="font-medium">
                {item.quantity}× {localize(item.name, locale)}
              </p>
              {item.selections.length > 0 && (
                <p className="text-sm text-stone-600">
                  {item.selections.map((s) => localize(s.optionName, locale)).join(', ')}
                </p>
              )}
            </div>
            <span className="tabular-nums">{formatPrice(item.lineTotalCents)}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
