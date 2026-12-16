import {
  LOCALES,
  type Locale,
  type PublicSettings,
  type ServiceType,
  type SettingsInput,
} from '@comanda/shared';
import { getEnv } from '../config/env.js';
import { Settings } from '../models/index.js';
import { deleteUnusedImages } from './images.js';
import { optional } from './serialize.js';

/** Cada cuánto se restablecen los datos de la demo pública. */
export const DEMO_RESET_MINUTES = 60;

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
    ...(getEnv().DEMO_MODE && { demo: { resetMinutes: DEMO_RESET_MINUTES } }),
  };
}

/** Todos los ajustes, incluidos los internos, para el panel de administración. */
export async function getAdminSettings(): Promise<SettingsInput> {
  const s = await getSettings();
  // `locales` y `demo` son de la instalación, no ajustes del local.
  const { locales: _locales, demo: _demo, ...settings } = await getPublicSettings();
  return {
    ...settings,
    timezone: s.timezone ?? DEFAULT_SETTINGS.timezone,
    kitchen: {
      lateAfterMinutes: s.kitchen?.lateAfterMinutes ?? DEFAULT_SETTINGS.kitchen.lateAfterMinutes,
    },
  };
}

export async function updateSettings(input: SettingsInput): Promise<SettingsInput> {
  // Los campos opcionales que no vienen se borran: así se puede quitar el logo o la reseña.
  const unset = Object.fromEntries(
    (['logoUrl', 'reviewUrl'] as const).filter((key) => !input[key]).map((key) => [key, 1]),
  );
  await Settings.updateOne({ key: 'main' }, { $set: input, $unset: unset }, { upsert: true });
  await deleteUnusedImages();
  return getAdminSettings();
}
