import { LOCALES, type Locale, type PublicSettings, type ServiceType } from '@comanda/shared';
import { Settings } from '../models/index.js';
import { optional } from './serialize.js';

export const DEFAULT_SETTINGS = {
  venueName: 'Mi local',
  primaryColor: '#c2410c',
  currency: 'EUR',
  timezone: 'Europe/Madrid',
  defaultLocale: 'es' as Locale,
  acceptingOrders: true,
  serviceTypes: ['dine_in', 'takeaway'] as ServiceType[],
  kiosk: { idleSeconds: 60, warningSeconds: 15 },
  kitchen: { lateAfterMinutes: 10 },
};

/** Devuelve la configuración del local y la crea con valores por defecto si todavía no existe. */
export async function getSettings() {
  const settings = await Settings.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: DEFAULT_SETTINGS },
    { upsert: true, returnDocument: 'after', lean: true },
  );
  if (!settings) throw new Error('No se pudo leer la configuración');
  return settings;
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const s = await getSettings();
  return {
    venueName: s.venueName,
    logoUrl: optional(s.logoUrl),
    primaryColor: s.primaryColor,
    currency: s.currency,
    defaultLocale: s.defaultLocale as Locale,
    locales: [...LOCALES],
    acceptingOrders: s.acceptingOrders,
    serviceTypes: s.serviceTypes as ServiceType[],
    reviewUrl: optional(s.reviewUrl),
    kiosk: {
      idleSeconds: s.kiosk?.idleSeconds ?? DEFAULT_SETTINGS.kiosk.idleSeconds,
      warningSeconds: s.kiosk?.warningSeconds ?? DEFAULT_SETTINGS.kiosk.warningSeconds,
    },
  };
}
