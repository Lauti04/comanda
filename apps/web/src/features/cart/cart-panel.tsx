import { localize } from '@comanda/shared';
import { ShoppingBag, Trash2, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/button';
import { QuantityStepper } from '../../components/ui/quantity-stepper';
import { useLocale } from '../../i18n';
import { cn } from '../../lib/cn';
import { useFormatPrice } from '../../lib/format';
import { useCartStore } from './cart-store';
import type { CartSummary } from './cart-summary';

/** Contenido del carrito. Se usa en el panel lateral (PC) y dentro de la hoja (celular). */
export function CartPanel({
  summary,
  canOrder,
  onCheckout,
  titleId,
  className,
}: {
  summary: CartSummary;
  canOrder: boolean;
  onCheckout?: () => void;
  titleId?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const formatPrice = useFormatPrice();
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);

  return (
    <section aria-labelledby={titleId} className={cn('flex min-h-0 flex-col', className)}>
      <header className="flex items-baseline justify-between gap-3 px-5 pt-5">
        <h2 id={titleId} className="text-xl font-black tracking-tight">
          {t('cart.title')}
        </h2>
        {summary.count > 0 && (
          <span className="text-sm text-stone-500">
            {t('cart.items', { count: summary.count })}
          </span>
        )}
      </header>

      {summary.items.length === 0 ? (
        <div className="grid flex-1 place-items-center px-5 py-12 text-center">
          <div>
            <ShoppingBag aria-hidden className="mx-auto size-10 text-stone-300" />
            <p className="mt-3 font-medium">{t('cart.empty')}</p>
            <p className="text-sm text-stone-500">{t('cart.emptyHint')}</p>
          </div>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 divide-y divide-stone-100 overflow-y-auto px-5">
          {summary.items.map((item) => {
            const name = item.product ? localize(item.product.name, locale) : '—';
            const options = item.ok
              ? item.priced.selections.map((s) => localize(s.optionName, locale)).join(', ')
              : '';
            return (
              <li key={item.line.key} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={cn('font-semibold', !item.ok && 'text-stone-400 line-through')}>
                      {name}
                    </p>
                    {options && <p className="mt-0.5 text-sm text-stone-500">{options}</p>}
                    {!item.ok && (
                      <p className="mt-1 flex items-center gap-1 text-sm font-medium text-amber-700">
                        <TriangleAlert aria-hidden className="size-4" />
                        {t('cart.unavailable')}
                      </p>
                    )}
                  </div>
                  <p className="font-semibold tabular-nums">
                    {item.ok ? formatPrice(item.priced.lineTotalCents) : ''}
                  </p>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <QuantityStepper
                    size="sm"
                    min={0}
                    value={item.line.quantity}
                    onChange={(q) => setQuantity(item.line.key, q)}
                    label={`${t('menu.quantity')}: ${name}`}
                  />
                  <button
                    type="button"
                    onClick={() => remove(item.line.key)}
                    aria-label={t('cart.remove', { name })}
                    className="grid size-10 place-items-center rounded-full text-stone-500 hover:bg-stone-100 hover:text-red-600"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <footer className="space-y-3 border-t border-stone-200 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-baseline justify-between text-lg font-black">
          <span>{t('cart.total')}</span>
          <span className="tabular-nums">{formatPrice(summary.totalCents)}</span>
        </div>
        {summary.hasInvalid && (
          <p className="text-sm text-amber-700">{t('cart.removeUnavailable')}</p>
        )}
        {onCheckout && (
          <Button
            size="lg"
            block
            disabled={summary.count === 0 || summary.hasInvalid || !canOrder}
            onClick={onCheckout}
          >
            {t('cart.checkout')}
          </Button>
        )}
      </footer>
    </section>
  );
}
