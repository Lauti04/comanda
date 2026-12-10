import type { Allergen, ProductTag } from '@comanda/shared';
import { Flame, Leaf, Sparkles, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';

const TAG_STYLES: Record<ProductTag, { icon: typeof Leaf; className: string }> = {
  vegan: { icon: Sprout, className: 'bg-emerald-50 text-emerald-800' },
  vegetarian: { icon: Leaf, className: 'bg-lime-50 text-lime-800' },
  spicy: { icon: Flame, className: 'bg-red-50 text-red-700' },
  new: { icon: Sparkles, className: 'bg-amber-50 text-amber-800' },
};

export function TagBadges({ tags, className }: { tags: ProductTag[]; className?: string }) {
  const { t } = useTranslation();
  if (tags.length === 0) return null;
  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)}>
      {tags.map((tag) => {
        const { icon: Icon, className: style } = TAG_STYLES[tag];
        return (
          <li
            key={tag}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
              style,
            )}
          >
            <Icon aria-hidden className="size-3.5" />
            {t(`tags.${tag}`)}
          </li>
        );
      })}
    </ul>
  );
}

export function AllergenList({ allergens }: { allergens: Allergen[] }) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="allergens-title">
      <h3 id="allergens-title" className="text-sm font-semibold text-stone-500">
        {t('menu.allergens')}
      </h3>
      {allergens.length === 0 ? (
        <p className="mt-1 text-sm text-stone-600">{t('menu.noAllergens')}</p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {allergens.map((allergen) => (
            <li
              key={allergen}
              className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700"
            >
              {t(`allergens.${allergen}`)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
