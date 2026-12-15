import { LOCALES } from '@comanda/shared';
import { useTranslation } from 'react-i18next';
import { setLocale, useLocale } from '../i18n';
import { cn } from '../lib/cn';

const LABELS = { es: 'ES', en: 'EN' } as const;
const NAMES = { es: 'Español', en: 'English' } as const;

/** Selector de idioma compacto. Recuerda la elección en este dispositivo. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t } = useTranslation();
  const current = useLocale();

  return (
    <div
      role="group"
      aria-label={t('common.language')}
      className={cn('inline-flex rounded-full bg-stone-200 p-1', className)}
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          // Incluye el texto visible: quien usa control por voz dice lo que ve ("ES").
          aria-label={`${LABELS[locale]} · ${NAMES[locale]}`}
          aria-pressed={current === locale}
          onClick={() => setLocale(locale)}
          className={cn(
            'min-h-9 min-w-11 rounded-full px-3 text-sm font-semibold transition-colors',
            current === locale ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600',
          )}
        >
          {LABELS[locale]}
        </button>
      ))}
    </div>
  );
}
