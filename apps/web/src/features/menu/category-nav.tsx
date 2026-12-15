import { localize, type MenuCategory } from '@comanda/shared';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../i18n';
import { cn } from '../../lib/cn';

/**
 * Navegación por categorías. Horizontal (chips con scroll) en celular y tablet,
 * vertical (barra lateral) en pantallas grandes, y "rail" en el tótem: una columna con
 * íconos grandes y el nombre abajo.
 */
export function CategoryNav({
  categories,
  activeId,
  onSelect,
  orientation,
}: {
  categories: Pick<MenuCategory, 'id' | 'name' | 'icon'>[];
  activeId: string | null;
  onSelect: (id: string) => void;
  orientation: 'horizontal' | 'vertical' | 'rail';
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const listRef = useRef<HTMLUListElement>(null);
  const horizontal = orientation === 'horizontal';
  const rail = orientation === 'rail';

  // Mantiene visible el chip activo al hacer scroll por la carta.
  useEffect(() => {
    if (!horizontal || !activeId) return;
    const chip = listRef.current?.querySelector<HTMLElement>(`[data-id="${activeId}"]`);
    const list = listRef.current;
    if (chip && list) {
      list.scrollTo({
        left: chip.offsetLeft - list.clientWidth / 2 + chip.clientWidth / 2,
        behavior: 'smooth',
      });
    }
  }, [activeId, horizontal]);

  return (
    <nav aria-label={t('menu.categories')}>
      <ul
        ref={listRef}
        className={cn(
          horizontal
            ? '-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:-mx-6 sm:px-6'
            : 'grid gap-1',
        )}
      >
        {categories.map((category) => {
          const active = category.id === activeId;
          return (
            <li key={category.id} data-id={category.id} className="shrink-0">
              <button
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => onSelect(category.id)}
                className={cn(
                  'flex items-center gap-2 font-semibold transition-colors',
                  rail ? 'flex-col justify-center text-center' : 'whitespace-nowrap',
                  horizontal
                    ? cn(
                        'min-h-11 rounded-full px-4 text-sm',
                        active
                          ? 'bg-brand text-brand-contrast shadow-sm'
                          : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100',
                      )
                    : cn(
                        'w-full rounded-2xl',
                        rail
                          ? 'min-h-24 px-1 py-3 text-sm leading-tight'
                          : 'min-h-12 px-4 text-left',
                        active
                          ? 'bg-brand-soft text-brand-ink'
                          : 'text-stone-700 hover:bg-stone-200/60',
                      ),
                )}
              >
                {category.icon && (
                  <span aria-hidden className={cn(rail && 'text-4xl')}>
                    {category.icon}
                  </span>
                )}
                {localize(category.name, locale)}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
