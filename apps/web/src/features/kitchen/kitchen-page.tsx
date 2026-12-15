import {
  ACTIVE_ORDER_STATUSES,
  formatOrderNumber,
  type OrderDto,
  type OrderStatus,
} from '@comanda/shared';
import { useQueryClient } from '@tanstack/react-query';
import { ChefHat, LogOut, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../../components/language-switcher';
import { Button } from '../../components/ui/button';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { Sheet } from '../../components/ui/sheet';
import { ApiError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { queryKeys, useActiveOrders } from '../../lib/queries';
import { useChime } from '../../lib/use-chime';
import { useStaffOrderEvents } from '../../lib/use-order-events';
import { useWakeLock } from '../../lib/use-wake-lock';
import { useLogout } from '../auth/session';
import { elapsedMinutes, useMergeOrder, useUpdateOrderStatus } from './kitchen-orders';
import { OrderTicket } from './order-ticket';

export type KitchenColumn = (typeof ACTIVE_ORDER_STATUSES)[number];

/** Hora actual que se actualiza sola, para el tiempo transcurrido de cada ticket. */
function useNow(intervalMs = 10_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/**
 * Pantalla de cocina. Con espacio muestra las tres columnas; en pantallas angostas,
 * una por vez con pestañas.
 */
export function KitchenPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const active = useActiveOrders();
  const mergeOrder = useMergeOrder();
  const updateStatus = useUpdateOrderStatus();
  const logout = useLogout();
  const chime = useChime('kitchen');
  const now = useNow();
  useWakeLock();
  const [tab, setTab] = useState<KitchenColumn>('received');
  const [cancelling, setCancelling] = useState<OrderDto | null>(null);
  const cancelTitleId = useId();

  const refresh = () => void queryClient.invalidateQueries({ queryKey: queryKeys.activeOrders });
  const connected = useStaffOrderEvents(({ type, order }) => {
    if (type === 'order.created') chime.play();
    mergeOrder(order);
    // Además se vuelve a pedir la lista: cubre un evento que llega durante una carga en curso.
    refresh();
  }, refresh);

  if (active.isPending) return <FullPageLoader />;
  // Con datos en pantalla, un corte momentáneo no tapa los tickets: se avisa en la cabecera.
  if (!active.data) {
    return <FullPageError error={active.error} onRetry={() => void active.refetch()} />;
  }

  const { orders, lateAfterMinutes } = active.data;
  const move = (order: OrderDto, status: OrderStatus) =>
    updateStatus.mutate({ id: order.id, status });
  const isLive = connected && !active.isError;

  return (
    <div className="flex min-h-dvh flex-col bg-stone-900 text-white md:h-dvh">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-3">
          <ChefHat aria-hidden className="size-7" />
          <h1 className="text-xl font-black">{t('kitchen.title')}</h1>
          <p role="status" className="flex items-center gap-2 text-sm font-medium text-stone-300">
            <span
              aria-hidden
              className={cn('size-2.5 rounded-full', isLive ? 'bg-emerald-400' : 'bg-amber-400')}
            />
            {t(isLive ? 'kitchen.connected' : 'kitchen.reconnecting')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <HeaderButton
            label={t(chime.enabled ? 'kitchen.soundOn' : 'kitchen.soundOff')}
            pressed={chime.enabled}
            onClick={chime.toggle}
          >
            {chime.enabled ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
          </HeaderButton>
          <LanguageSwitcher />
          <HeaderButton label={t('auth.logout')} onClick={() => logout.mutate()}>
            <LogOut aria-hidden />
          </HeaderButton>
        </div>
      </header>

      {chime.blocked && (
        <p className="bg-amber-300 px-4 py-2 text-center font-semibold text-stone-900">
          {t('kitchen.soundBlocked')}
        </p>
      )}
      {updateStatus.isError && (
        <p role="alert" className="bg-red-700 px-4 py-2 text-center font-semibold">
          {t(
            updateStatus.error instanceof ApiError && updateStatus.error.status === 409
              ? 'kitchen.changed'
              : 'kitchen.updateFailed',
          )}
        </p>
      )}

      <div className="grid grid-cols-3 gap-2 p-3 md:hidden">
        {ACTIVE_ORDER_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={tab === status}
            onClick={() => setTab(status)}
            className="min-h-12 rounded-xl bg-white/10 px-2 text-sm font-bold aria-pressed:bg-white aria-pressed:text-stone-900"
          >
            <span className="block">{t(`kitchen.columns.${status}`)}</span>
            <span className="tabular-nums">{orders.filter((o) => o.status === status).length}</span>
          </button>
        ))}
      </div>

      <main className="grid min-h-0 flex-1 gap-4 p-3 md:grid-cols-3 md:p-4">
        {ACTIVE_ORDER_STATUSES.map((status) => {
          const column = orders.filter((o) => o.status === status);
          return (
            <section
              key={status}
              aria-label={t(`kitchen.columns.${status}`)}
              className={cn('min-h-0 flex-col md:flex', tab === status ? 'flex' : 'hidden')}
            >
              <h2 className="mb-3 hidden items-center justify-between text-lg font-bold md:flex">
                {t(`kitchen.columns.${status}`)}
                <span className="rounded-full bg-white/15 px-3 tabular-nums">{column.length}</span>
              </h2>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-1">
                {column.length === 0 && (
                  <p className="rounded-2xl border-2 border-dashed border-white/15 p-8 text-center text-stone-400">
                    {t(`kitchen.empty.${status}`)}
                  </p>
                )}
                {column.map((order) => {
                  const minutes = elapsedMinutes(order.createdAt, now);
                  return (
                    <OrderTicket
                      key={order.id}
                      order={order}
                      minutes={minutes}
                      isLate={status !== 'ready' && minutes >= lateAfterMinutes}
                      isUpdating={updateStatus.isPending && updateStatus.variables.id === order.id}
                      onMove={(to) => move(order, to)}
                      onCancel={() => setCancelling(order)}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>

      <Sheet
        open={cancelling !== null}
        onClose={() => setCancelling(null)}
        labelledBy={cancelTitleId}
      >
        {cancelling && (
          <div className="space-y-4 p-6 text-stone-900">
            <h2 id={cancelTitleId} className="text-2xl font-black">
              {t('kitchen.cancelTitle', { number: formatOrderNumber(cancelling.number) })}
            </h2>
            <p className="text-stone-600">{t('kitchen.cancelText')}</p>
            <div className="flex flex-col gap-3 sm:flex-row-reverse">
              <Button
                size="lg"
                className="flex-1"
                onClick={() => {
                  move(cancelling, 'cancelled');
                  setCancelling(null);
                }}
              >
                {t('kitchen.cancelConfirm')}
              </Button>
              <Button
                size="lg"
                variant="secondary"
                className="flex-1"
                onClick={() => setCancelling(null)}
              >
                {t('kitchen.cancelKeep')}
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function HeaderButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-xl bg-white/10 hover:bg-white/20"
    >
      {children}
    </button>
  );
}
