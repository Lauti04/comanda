import { LIMITS } from '@comanda/shared';
import { Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';

/** Botones − cantidad +. El mínimo puede ser 0 (en el carrito, 0 quita la línea). */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = LIMITS.maxQuantityPerItem,
  size = 'md',
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  label?: string;
}) {
  const { t } = useTranslation();
  const button = cn(
    'grid place-items-center rounded-full bg-white ring-1 ring-stone-300 transition-colors hover:bg-stone-100 disabled:opacity-40',
    size === 'sm' ? 'size-9' : 'size-11',
  );

  return (
    <div
      role="group"
      aria-label={label ?? t('menu.quantity')}
      className="inline-flex items-center gap-3"
    >
      <button
        type="button"
        className={button}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={t('menu.decrease')}
      >
        <Minus aria-hidden className="size-4" />
      </button>
      <output aria-live="polite" className="min-w-6 text-center font-bold tabular-nums">
        {value}
      </output>
      <button
        type="button"
        className={button}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={t('menu.increase')}
      >
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}
