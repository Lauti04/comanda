import { LOCALES, type Locale } from '@comanda/shared';
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import en from './en.json';
import es from './es.json';

const STORAGE_KEY = 'comanda.locale';

export const resources = { es: { translation: es }, en: { translation: en } } as const;

const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

/**
 * Idioma inicial: el que eligió el usuario antes, si no el del navegador,
 * y si no el idioma por defecto del local (se aplica cuando llegan los ajustes).
 */
export function detectLocale(fallback: Locale = 'es'): Locale {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (isLocale(stored)) return stored;
  const browser = navigator.language.slice(0, 2);
  return isLocale(browser) ? browser : fallback;
}

export function hasStoredLocale(): boolean {
  return isLocale(localStorage.getItem(STORAGE_KEY));
}

export function setLocale(locale: Locale, remember = true): void {
  if (remember) localStorage.setItem(STORAGE_KEY, locale);
  void i18n.changeLanguage(locale);
}

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

void i18n.use(initReactI18next).init({
  resources,
  lng: detectLocale(),
  fallbackLng: 'es',
  interpolation: { escapeValue: false }, // React ya escapa el contenido.
  returnNull: false,
});

/** Idioma actual, tipado como Locale para usarlo con localize() y formatPrice(). */
export function useLocale(): Locale {
  const { i18n: instance } = useTranslation();
  return isLocale(instance.language) ? instance.language : 'es';
}

export default i18n;
