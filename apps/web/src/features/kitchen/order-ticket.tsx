import {
  formatOrderNumber,
  localize,
  nextStatus,
  type OrderDto,
  type OrderLineDto,
  type OrderStatus,
} from '@comanda/shared';
import { Clock, ShoppingBag, Undo2, Utensils, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/button';
import { useLocale } from '../../i18n';
import { cn } from '../../lib/cn';
import type { KitchenColumn } from './kitchen-page';

const PREVIOUS: Partial<Record<OrderStatus, OrderStatus>> = {
  preparing: 'received',
  ready: 'preparing',
};

/** Ticket de cocina: letra grande, opciones agrupadas y un botón enorme para avanzar. */
export function OrderTicket({
  order,
  minutes,
  isLate,
  isUpdating,
  onMove,
  onCancel,
}: {
  order: OrderDto;
  minutes: number;
  isLate: boolean;
  isUpdating: boolean;
  onMove: (status: OrderStatus) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const number = formatOrderNumber(order.number);
  const next = nextStatus(order.status);
  const previous = PREVIOUS[order.status];
  const action = t(`kitchen.advance.${order.status as KitchenColumn}`);

  return (
    <article
      aria-label={t('kitchen.ticket', { number })}
      className={cn(
        '@container overflow-hidden rounded-2xl bg-white text-stone-900 shadow-lg ring-4',
        isLate ? 'ring-red-500' : 'ring-transparent',
      )}
    >
      <header
        className={cn(
          'flex items-center justify-between gap-3 px-4 py-3',
          isLate ? 'bg-red-100' : 'bg-stone-100',
        )}
      >
        <p className="text-4xl font-black tabular-nums">{number}</p>
        <div className="text-right">
          <p className="flex items-center justify-end gap-1.5 font-bold">
            {order.serviceType === 'takeaway' ? (
              <ShoppingBag aria-hidden className="size-4" />
            ) : (
              <Utensils aria-hidden className="size-4" />
            )}
            {order.tableNumber
              ? t('menu.table', { number: order.tableNumber })
              : t(order.serviceType === 'takeaway' ? 'kitchen.takeaway' : 'kitchen.dineIn')}
          </p>
          <p
            className={cn(
              'flex items-center justify-end gap-1.5 text-sm font-semibold tabular-nums',
              isLate ? 'text-red-700' : 'text-stone-600',
            )}
          >
            <Clock aria-hidden className="size-3.5" />
            {t('kitchen.minutes', { count: minutes })}
            {isLate && (
              // En un ticket angosto alcanza con el rojo; el texto queda para lectores de pantalla.
              <span className="sr-only @xs:not-sr-only">· {t('kitchen.late')}</span>
            )}
          </p>
        </div>
      </header>

      <ul className="divide-y divide-stone-200 px-4">
        {order.items.map((item, index) => (
          <TicketLine key={index} item={item} />
        ))}
      </ul>

      {/* Con poco ancho, el botón principal ocupa una fila propia arriba de los secundarios. */}
      <footer className="flex flex-wrap-reverse gap-2 p-3 @xs:flex-nowrap">
        {previous && (
          <Button
            variant="secondary"
            size="lg"
            className="flex-1 px-4 @xs:flex-none"
            disabled={isUpdating}
            aria-label={t('kitchen.back', { number })}
            onClick={() => onMove(previous)}
          >
            <Undo2 aria-hidden className="size-5" />
          </Button>
        )}
        <Button
          variant="secondary"
          size="lg"
          className="flex-1 px-4 text-red-700 @xs:flex-none"
          disabled={isUpdating}
          aria-label={t('kitchen.cancel', { number })}
          onClick={onCancel}
        >
          <X aria-hidden className="size-5" />
        </Button>
        {next && (
          <Button
            size="lg"
            className="basis-full px-3 text-lg @xs:flex-1 @xs:basis-0"
            disabled={isUpdating}
            aria-label={t('kitchen.advanceLabel', { action, number })}
            onClick={() => onMove(next)}
          >
            {action}
          </Button>
        )}
      </footer>
    </article>
  );
}

function TicketLine({ item }: { item: OrderLineDto }) {
  const locale = useLocale();
  // "Salsas: Yogur, Picante" en una sola línea por grupo, en el orden de la carta.
  const groups = new Map<string, string[]>();
  for (const selection of item.selections) {
    const group = localize(selection.groupName, locale);
    groups.set(group, [...(groups.get(group) ?? []), localize(selection.optionName, locale)]);
  }

  return (
    <li className="py-3">
      <p className="text-lg leading-tight font-bold">
        <span className="tabular-nums">{item.quantity}×</span> {localize(item.name, locale)}
      </p>
      {[...groups].map(([group, options]) => (
        <p key={group} className="mt-1 leading-snug">
          <span className="text-stone-500">{group}: </span>
          <span className="font-semibold">{options.join(', ')}</span>
        </p>
      ))}
    </li>
  );
}
