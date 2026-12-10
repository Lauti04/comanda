import { formatPrice } from '@comanda/shared';
import { useCallback } from 'react';
import { useAppSettings } from '../app/use-app-settings';
import { useLocale } from '../i18n';

/** Formatea céntimos con la moneda del local y el idioma actual: 1250 → "12,50 €". */
export function useFormatPrice() {
  const locale = useLocale();
  const { currency } = useAppSettings();
  return useCallback((cents: number) => formatPrice(cents, currency, locale), [currency, locale]);
}
