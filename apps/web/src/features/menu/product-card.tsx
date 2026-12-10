import { localize, type MenuProduct } from '@comanda/shared';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../i18n';
import { cn } from '../../lib/cn';
import { useFormatPrice } from '../../lib/format';
import { TagBadges } from './product-badges';

/**
 * Tarjeta de producto. En el celular es horizontal (texto a la izquierda, foto chica a la
 * derecha) para que entren más productos en pantalla; desde sm pasa a vertical con foto arriba.
 */
export function ProductCard({ product, onOpen }: { product: MenuProduct; onOpen: () => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const formatPrice = useFormatPrice();
  const name = localize(product.name, locale);
  const description = product.description ? localize(product.description, locale) : '';

  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={!product.available}
      aria-label={
        product.available ? t('menu.openProduct', { name }) : `${name} · ${t('menu.soldOut')}`
      }
      className={cn(
        'group flex h-full w-full gap-4 rounded-3xl bg-white p-3 text-left shadow-sm ring-1 ring-stone-200 transition',
        'hover:shadow-md hover:ring-brand-muted disabled:cursor-not-allowed disabled:hover:shadow-sm disabled:hover:ring-stone-200',
        'sm:flex-col sm:gap-0 sm:overflow-hidden sm:p-0',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col sm:order-2 sm:p-4">
        <h3 className="leading-snug font-bold">{name}</h3>
        {description && <p className="mt-1 line-clamp-2 text-sm text-stone-600">{description}</p>}
        <TagBadges tags={product.tags} className="mt-2" />
        <p className="mt-auto pt-3 font-bold tabular-nums">
          {product.available ? (
            formatPrice(product.priceCents)
          ) : (
            <span className="text-stone-500">{t('menu.soldOut')}</span>
          )}
        </p>
      </div>

      <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl bg-stone-100 sm:order-1 sm:aspect-[4/3] sm:size-auto sm:w-full sm:rounded-none">
        {product.imageUrl && (
          <img
            src={product.imageUrl}
            alt=""
            loading="lazy"
            width={400}
            height={300}
            className={cn(
              'size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]',
              !product.available && 'opacity-50 grayscale',
            )}
          />
        )}
      </div>
    </button>
  );
}
