import 'i18next';
import type es from './es.json';

// Claves de traducción tipadas: t('landing.titel') es un error de TypeScript.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof es };
  }
}
