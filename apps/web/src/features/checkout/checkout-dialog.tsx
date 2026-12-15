import { localize } from '@comanda/shared';
import { TriangleAlert, Wallet } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/button';
import { Sheet } from '../../components/ui/sheet';
import { useLocale } from '../../i18n';
import { useFormatPrice } from '../../lib/format';
import type { CartSummary } from '../cart/cart-summary';
import { checkoutErrorCode } from './use-place-order';

/** Último paso antes de enviar: resumen del pedido, mesa, total y aviso de pago en el local. */
export function CheckoutDialog({
  open,
  onClose,
  summary,
  context,
  payNote,
  isSending,
  error,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  summary: CartSummary;
  /** Por ejemplo "Mesa 4" o "Para llevar". */
  context: string;
  /** Dónde se paga; por defecto, en el local al terminar. */
  payNote?: string;
  isSending: boolean;
  error: unknown;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const formatPrice = useFormatPrice();
  const titleId = useId();
  const errorCode = error ? checkoutErrorCode(error) : null;

  return (
    <Sheet open={open} onClose={onClose} labelledBy={titleId}>
      <div className="flex max-h-[inherit] flex-col">
        <header className="px-5 pt-5 sm:px-6">
          <p className="text-sm font-semibold text-brand-ink">{context}</p>
          <h2 id={titleId} className="text-2xl font-black tracking-tight">
            {t('checkout.title')}
          </h2>
        </header>

        <ul className="min-h-0 flex-1 divide-y divide-stone-100 overflow-y-auto px-5 sm:px-6">
          {summary.items.map((item) =>
            item.ok ? (
              <li key={item.line.key} className="flex justify-between gap-4 py-3">
                <div>
                  <p className="font-semibold">
                    <span className="text-brand-ink tabular-nums">{item.priced.quantity}×</span>{' '}
                    {localize(item.priced.name, locale)}
                  </p>
                  {item.priced.selections.length > 0 && (
                    <p className="text-sm text-stone-500">
                      {item.priced.selections.map((s) => localize(s.optionName, locale)).join(', ')}
                    </p>
                  )}
                </div>
                <p className="font-semibold tabular-nums">
                  {formatPrice(item.priced.lineTotalCents)}
                </p>
              </li>
            ) : null,
          )}
        </ul>

        <footer className="space-y-3 border-t border-stone-200 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <Wallet aria-hidden className="size-4" />
            {payNote ?? t('checkout.payAtVenue')}
          </p>
          {errorCode && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800"
            >
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {errorCode === 'network' ? t('errors.network') : t(`checkout.errors.${errorCode}`)}
            </p>
          )}
          <Button size="lg" block disabled={isSending} onClick={onConfirm}>
            {isSending
              ? t('checkout.sending')
              : t('checkout.send', { price: formatPrice(summary.totalCents) })}
          </Button>
          <Button variant="ghost" block onClick={onClose} disabled={isSending}>
            {t('checkout.keepOrdering')}
          </Button>
        </footer>
      </div>
    </Sheet>
  );
}
