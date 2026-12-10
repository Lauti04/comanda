import { ShoppingBag } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/button';
import { Sheet } from '../../components/ui/sheet';
import { useFormatPrice } from '../../lib/format';
import { CartPanel } from './cart-panel';
import type { CartSummary } from './cart-summary';

/**
 * Celular y tablet: barra fija abajo, en la zona del pulgar, que abre el carrito como hoja.
 * Solo aparece cuando hay algo en el carrito.
 */
export function CartBar({
  summary,
  canOrder,
  onCheckout,
}: {
  summary: CartSummary;
  canOrder: boolean;
  onCheckout?: () => void;
}) {
  const { t } = useTranslation();
  const formatPrice = useFormatPrice();
  const [open, setOpen] = useState(false);
  const titleId = useId();

  if (summary.items.length === 0) return null;

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-stone-50 via-stone-50/95 to-transparent px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
        <Button size="lg" block onClick={() => setOpen(true)} className="justify-between shadow-lg">
          <span className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-full bg-white/25 text-sm tabular-nums">
              {summary.count}
            </span>
            {t('cart.view')}
          </span>
          <span className="tabular-nums">{formatPrice(summary.totalCents)}</span>
          <ShoppingBag aria-hidden className="sr-only" />
        </Button>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} labelledBy={titleId}>
        <CartPanel
          summary={summary}
          canOrder={canOrder}
          titleId={titleId}
          className="max-h-[inherit]"
          onCheckout={
            onCheckout &&
            (() => {
              setOpen(false);
              onCheckout();
            })
          }
        />
      </Sheet>
    </>
  );
}
