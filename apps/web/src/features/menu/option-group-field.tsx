import { localize, type MenuProduct } from '@comanda/shared';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../i18n';
import { cn } from '../../lib/cn';
import { useFormatPrice } from '../../lib/format';

type OptionGroup = MenuProduct['optionGroups'][number];

/** Elección única obligatoria (radio) o múltiple/opcional (checkbox), según las reglas del grupo. */
export function OptionGroupField({
  group,
  selected,
  onChange,
}: {
  group: OptionGroup;
  selected: string[];
  onChange: (optionIds: string[]) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const formatPrice = useFormatPrice();
  // Un radio no se puede desmarcar: solo sirve cuando hay que elegir exactamente uno.
  const isRadio = group.minSelect === 1 && group.maxSelect === 1;
  const isFull = selected.length >= group.maxSelect;
  const name = localize(group.name, locale);

  const rule =
    group.minSelect === 0
      ? t('menu.chooseUpTo', { max: group.maxSelect })
      : isRadio
        ? t('menu.chooseOne')
        : group.minSelect === group.maxSelect
          ? t('menu.chooseExactly', { count: group.minSelect })
          : t('menu.chooseRange', { min: group.minSelect, max: group.maxSelect });

  const toggle = (optionId: string, checked: boolean) => {
    if (isRadio) onChange([optionId]);
    else onChange(checked ? [...selected, optionId] : selected.filter((id) => id !== optionId));
  };

  return (
    <fieldset>
      <legend className="flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-base font-bold">{name}</span>
        <span className="flex items-center gap-2 text-sm text-stone-500">
          {rule}
          {group.minSelect > 0 && (
            <span className="rounded-full bg-stone-900 px-2 py-0.5 text-xs font-semibold text-white">
              {t('menu.required')}
            </span>
          )}
        </span>
      </legend>

      <div className="mt-3 grid gap-2">
        {group.options.map((option) => {
          const checked = selected.includes(option.id);
          const disabled = !option.available || (!isRadio && !checked && isFull);
          return (
            <label
              key={option.id}
              className={cn(
                'flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 ring-1 ring-stone-200 transition-colors select-none',
                'has-checked:bg-brand-soft has-checked:ring-2 has-checked:ring-brand',
                'has-disabled:cursor-not-allowed has-disabled:opacity-50',
              )}
            >
              <input
                type={isRadio ? 'radio' : 'checkbox'}
                name={`group-${group.id}`}
                checked={checked}
                disabled={disabled}
                onChange={(e) => toggle(option.id, e.target.checked)}
                className="size-5 shrink-0 accent-brand"
              />
              <span className="flex-1 font-medium">{localize(option.name, locale)}</span>
              <span className="text-sm text-stone-600 tabular-nums">
                {!option.available
                  ? t('menu.soldOut')
                  : option.priceDeltaCents > 0
                    ? `+${formatPrice(option.priceDeltaCents)}`
                    : ''}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
