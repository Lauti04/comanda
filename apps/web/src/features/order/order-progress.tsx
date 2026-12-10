import type { OrderStatus } from '@comanda/shared';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';

const STEPS = [
  'received',
  'preparing',
  'ready',
  'completed',
] as const satisfies readonly OrderStatus[];

/** Barra de pasos Recibido → En preparación → Listo → Entregado. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const { t } = useTranslation();
  const current = STEPS.indexOf(status as (typeof STEPS)[number]);

  return (
    <ol aria-label={t('order.progress')} className="grid grid-cols-4 gap-2">
      {STEPS.map((step, index) => {
        const done = index < current || status === 'completed';
        const active = index === current && status !== 'completed';
        return (
          <li
            key={step}
            aria-current={active ? 'step' : undefined}
            className="flex flex-col items-center gap-2 text-center"
          >
            <span
              className={cn(
                'grid size-9 place-items-center rounded-full text-sm font-bold transition-colors',
                done && 'bg-brand text-brand-contrast',
                active && 'bg-brand text-brand-contrast ring-4 ring-brand-muted',
                !done && !active && 'bg-stone-200 text-stone-500',
              )}
            >
              {done ? <Check aria-hidden className="size-4" /> : index + 1}
            </span>
            <span
              className={cn(
                'text-xs leading-tight font-medium',
                done || active ? 'text-stone-900' : 'text-stone-500',
              )}
            >
              {t(`order.status.${step}`)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
