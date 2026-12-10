import { z } from 'zod';
import { LOCALES, SERVICE_TYPES } from '../constants.js';
import { imageUrlSchema, uniqueArray } from './common.js';

export const settingsInputSchema = z.object({
  venueName: z.string().trim().min(1).max(60),
  logoUrl: imageUrlSchema.optional(),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, 'Usá un color hexadecimal, por ejemplo #ea580c'),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Código de moneda ISO, por ejemplo EUR'),
  defaultLocale: z.enum(LOCALES),
  acceptingOrders: z.boolean(),
  serviceTypes: uniqueArray(z.enum(SERVICE_TYPES)).min(1),
  reviewUrl: z.url({ protocol: /^https?$/ }).optional(),
  kiosk: z
    .object({
      idleSeconds: z.int().min(15).max(600),
      warningSeconds: z.int().min(5).max(60),
    })
    .refine((k) => k.warningSeconds < k.idleSeconds, {
      message: 'El aviso tiene que aparecer antes de que se reinicie',
      path: ['warningSeconds'],
    }),
  kitchen: z.object({ lateAfterMinutes: z.int().min(1).max(120) }),
});
export type SettingsInput = z.infer<typeof settingsInputSchema>;
