import { localize, priceOrderItem, type MenuProduct, type SelectionInput } from '@comanda/shared';
import { X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/button';
import { QuantityStepper } from '../../components/ui/quantity-stepper';
import { Sheet } from '../../components/ui/sheet';
import { useLocale } from '../../i18n';
import { useFormatPrice } from '../../lib/format';
import { OptionGroupField } from './option-group-field';
import { AllergenList, TagBadges } from './product-badges';

export interface AddToCartInput {
  productId: string;
  quantity: number;
  selections: SelectionInput[];
}

/**
 * Elecciones iniciales: en los grupos de "elegí exactamente 1" se marca la primera opción
 * disponible (tamaño mediano, carne de pollo…). Ahorra toques y el cliente puede cambiarla.
 */
function defaultSelections(product: MenuProduct): Record<string, string[]> {
  return Object.fromEntries(
    product.optionGroups.map((g) => {
      const first = g.options.find((o) => o.available);
      return [g.id, g.minSelect === 1 && g.maxSelect === 1 && first ? [first.id] : []];
    }),
  );
}

function ProductDialogContent({
  product,
  canOrder,
  onAdd,
  onClose,
  titleId,
}: {
  product: MenuProduct;
  canOrder: boolean;
  onAdd: (input: AddToCartInput) => void;
  onClose: () => void;
  titleId: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const formatPrice = useFormatPrice();
  const [quantity, setQuantity] = useState(1);
  const [chosen, setChosen] = useState(() => defaultSelections(product));

  const selections: SelectionInput[] = Object.entries(chosen)
    .filter(([, optionIds]) => optionIds.length > 0)
    .map(([groupId, optionIds]) => ({ groupId, optionIds }));

  // Misma función que usa el servidor: lo que ve el cliente es lo que se le va a cobrar.
  const result = useMemo(
    () => priceOrderItem(product, { quantity, selections }),
    // selections se deriva de chosen
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [product, quantity, chosen],
  );

  const estimatedCents = result.ok
    ? result.line.lineTotalCents
    : (product.priceCents +
        product.optionGroups
          .flatMap((g) => g.options.filter((o) => chosen[g.id]?.includes(o.id)))
          .reduce((sum, o) => sum + o.priceDeltaCents, 0)) *
      quantity;

  const missingGroup =
    !result.ok && result.error.code === 'TOO_FEW_OPTIONS'
      ? product.optionGroups.find((g) => g.id === result.error.groupId)
      : undefined;

  const name = localize(product.name, locale);
  const description = product.description ? localize(product.description, locale) : '';

  return (
    <div className="flex max-h-[inherit] flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="relative">
          {product.imageUrl && (
            <img src={product.imageUrl} alt="" className="aspect-[2/1] w-full object-cover" />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('menu.close')}
            className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white/90 shadow-md backdrop-blur hover:bg-white"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <header>
            <h2 id={titleId} className="text-2xl font-black tracking-tight">
              {name}
            </h2>
            {description && <p className="mt-2 text-stone-600">{description}</p>}
            <TagBadges tags={product.tags} className="mt-3" />
          </header>

          {product.optionGroups.map((group) => (
            <OptionGroupField
              key={group.id}
              group={group}
              selected={chosen[group.id] ?? []}
              onChange={(optionIds) => setChosen((prev) => ({ ...prev, [group.id]: optionIds }))}
            />
          ))}

          <AllergenList allergens={product.allergens} />
        </div>
      </div>

      <footer className="border-t border-stone-200 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
        {missingGroup && (
          <p className="mb-3 text-center text-sm font-medium text-amber-700" role="status">
            {t('menu.missing', { group: localize(missingGroup.name, locale) })}
          </p>
        )}
        <div className="flex items-center gap-4">
          <QuantityStepper value={quantity} onChange={setQuantity} />
          <Button
            size="lg"
            block
            disabled={!result.ok || !canOrder}
            onClick={() => onAdd({ productId: product.id, quantity, selections })}
          >
            {t('menu.addToCart', { price: formatPrice(estimatedCents) })}
          </Button>
        </div>
      </footer>
    </div>
  );
}

export function ProductDialog({
  product,
  canOrder,
  onAdd,
  onClose,
}: {
  product: MenuProduct | null;
  canOrder: boolean;
  onAdd: (input: AddToCartInput) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  return (
    <Sheet open={product !== null} onClose={onClose} labelledBy={titleId}>
      {product && (
        // key: al abrir otro producto, el estado (cantidad, opciones) empieza de cero.
        <ProductDialogContent
          key={product.id}
          product={product}
          canOrder={canOrder}
          onAdd={onAdd}
          onClose={onClose}
          titleId={titleId}
        />
      )}
    </Sheet>
  );
}
