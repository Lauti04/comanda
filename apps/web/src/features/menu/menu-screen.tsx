import {
  localize,
  type CreateOrderInput,
  type CreateOrderResponse,
  type MenuProduct,
  type OrderItemInput,
} from '@comanda/shared';
import { CircleCheck, Store } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSettings } from '../../app/use-app-settings';
import { LanguageSwitcher } from '../../components/language-switcher';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { VenueBrand } from '../../components/venue-brand';
import { useLocale } from '../../i18n';
import { useMenu } from '../../lib/queries';
import { CartBar } from '../cart/cart-bar';
import { CartPanel } from '../cart/cart-panel';
import { useCartStore } from '../cart/cart-store';
import { summarizeCart } from '../cart/cart-summary';
import { CheckoutDialog } from '../checkout/checkout-dialog';
import { usePlaceOrder } from '../checkout/use-place-order';
import { CategoryNav } from './category-nav';
import { ProductCard } from './product-card';
import { ProductDialog, type AddToCartInput } from './product-dialog';
import { useActiveSection } from './use-active-section';

/**
 * Carta con carrito. La usan la mesa (QR) y, más adelante, el tótem.
 *
 * Layout:
 * - Celular/tablet: categorías en chips arriba, productos en 1–2 columnas, carrito en barra abajo.
 * - PC (lg+): categorías a la izquierda, productos al centro, carrito fijo a la derecha.
 */
export interface CheckoutConfig {
  /** Se muestra en la confirmación, por ejemplo "Mesa 4". */
  contextLabel: string;
  /** Completa el pedido con lo que depende del contexto (canal, mesa, tipo de servicio). */
  toOrder: (items: OrderItemInput[]) => CreateOrderInput;
  onPlaced: (response: CreateOrderResponse) => void;
}

export function MenuScreen({
  scope,
  headerExtra,
  checkout,
}: {
  /** Contexto del carrito: cambiarlo lo vacía (otra mesa, el tótem). */
  scope: string;
  headerExtra?: ReactNode;
  checkout?: CheckoutConfig;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const settings = useAppSettings();
  const menu = useMenu();
  const lines = useCartStore((s) => s.lines);
  const setScope = useCartStore((s) => s.setScope);
  const add = useCartStore((s) => s.add);
  const clearCart = useCartStore((s) => s.clear);
  const placeOrder = usePlaceOrder();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [openProduct, setOpenProduct] = useState<MenuProduct | null>(null);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  useEffect(() => setScope(scope), [scope, setScope]);

  // Aviso breve de "agregado" que también leen los lectores de pantalla.
  useEffect(() => {
    if (!lastAdded) return;
    const timer = setTimeout(() => setLastAdded(null), 2500);
    return () => clearTimeout(timer);
  }, [lastAdded]);

  const categories = useMemo(() => menu.data?.categories ?? [], [menu.data]);
  const products = useMemo(
    () => new Map(categories.flatMap((c) => c.products).map((p) => [p.id, p])),
    [categories],
  );
  const summary = useMemo(() => summarizeCart(lines, products), [lines, products]);
  const [activeId, setActiveId] = useActiveSection(categories.map((c) => c.id));
  const canOrder = settings.acceptingOrders;

  if (menu.isPending) return <FullPageLoader />;
  if (menu.isError) return <FullPageError error={menu.error} onRetry={() => void menu.refetch()} />;

  const scrollToCategory = (id: string) => {
    setActiveId(id);
    document
      .querySelector(`[data-category-id="${id}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const onCheckout = checkout
    ? () => {
        placeOrder.reset();
        setCheckoutOpen(true);
      }
    : undefined;

  const confirmOrder = () => {
    if (!checkout) return;
    const items = summary.items
      .filter((item) => item.ok)
      .map(({ line }) => ({
        productId: line.productId,
        quantity: line.quantity,
        selections: line.selections,
      }));
    placeOrder.mutate(checkout.toOrder(items), {
      onSuccess: (response) => {
        clearCart();
        setCheckoutOpen(false);
        checkout.onPlaced(response);
      },
    });
  };

  const handleAdd = (input: AddToCartInput) => {
    add(input);
    setLastAdded(openProduct ? localize(openProduct.name, locale) : null);
    setOpenProduct(null);
  };

  return (
    <div className="min-h-dvh pb-28 lg:pb-0">
      <header className="sticky top-0 z-20 border-b border-stone-200/70 bg-stone-50/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <VenueBrand settings={settings} />
            {headerExtra}
          </div>
          <LanguageSwitcher />
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:hidden">
          <CategoryNav
            categories={categories}
            activeId={activeId}
            onSelect={scrollToCategory}
            orientation="horizontal"
          />
        </div>
      </header>

      {!canOrder && (
        <p
          role="status"
          className="mx-auto mt-4 flex max-w-7xl items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-amber-900 ring-1 ring-amber-200 sm:mx-6 xl:mx-auto"
        >
          <Store aria-hidden className="size-5 shrink-0" />
          {t('menu.closedBanner')}
        </p>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)_22rem] lg:gap-8">
        <aside className="hidden lg:block">
          <div className="sticky top-24 py-6">
            <CategoryNav
              categories={categories}
              activeId={activeId}
              onSelect={scrollToCategory}
              orientation="vertical"
            />
          </div>
        </aside>

        <main className="space-y-10 py-6">
          {categories.length === 0 && (
            <p className="py-20 text-center text-stone-500">{t('menu.empty')}</p>
          )}
          {categories.map((category) => (
            <section
              key={category.id}
              data-category-id={category.id}
              aria-labelledby={`category-${category.id}`}
              className="scroll-mt-36 lg:scroll-mt-24"
            >
              <h2
                id={`category-${category.id}`}
                className="mb-4 text-2xl font-black tracking-tight"
              >
                {category.icon && (
                  <span aria-hidden className="mr-2">
                    {category.icon}
                  </span>
                )}
                {localize(category.name, locale)}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {category.products.map((product) => (
                  <li key={product.id}>
                    <ProductCard product={product} onOpen={() => setOpenProduct(product)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </main>

        <aside className="hidden lg:block">
          <div className="sticky top-24 my-6 flex max-h-[calc(100dvh-7.5rem)] flex-col rounded-3xl bg-white shadow-sm ring-1 ring-stone-200">
            <CartPanel
              summary={summary}
              canOrder={canOrder}
              onCheckout={onCheckout}
              titleId="cart-panel-title"
              className="flex-1"
            />
          </div>
        </aside>
      </div>

      <CartBar summary={summary} canOrder={canOrder} onCheckout={onCheckout} />

      {checkout && (
        <CheckoutDialog
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          summary={summary}
          context={checkout.contextLabel}
          isSending={placeOrder.isPending}
          error={placeOrder.error}
          onConfirm={confirmOrder}
        />
      )}

      <ProductDialog
        product={openProduct}
        canOrder={canOrder}
        onAdd={handleAdd}
        onClose={() => setOpenProduct(null)}
      />

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4"
      >
        {lastAdded && (
          <p className="flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
            <CircleCheck aria-hidden className="size-4 text-emerald-400" />
            {t('menu.added', { name: lastAdded })}
          </p>
        )}
      </div>
    </div>
  );
}
