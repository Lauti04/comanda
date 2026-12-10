import { type InferSchemaType, model, Schema } from 'mongoose';
import { LOCALES, SERVICE_TYPES } from '@comanda/shared';

/** Documento único con la configuración del local. */
const settingsSchema = new Schema(
  {
    /** Siempre 'main'. El índice único evita que se creen dos configuraciones. */
    key: { type: String, default: 'main', unique: true },
    venueName: { type: String, required: true },
    logoUrl: String,
    primaryColor: { type: String, required: true },
    currency: { type: String, required: true },
    timezone: { type: String, default: 'Europe/Madrid' },
    defaultLocale: { type: String, enum: LOCALES, required: true },
    acceptingOrders: { type: Boolean, default: true },
    serviceTypes: { type: [String], enum: SERVICE_TYPES, default: [...SERVICE_TYPES] },
    reviewUrl: String,
    kiosk: {
      idleSeconds: { type: Number, default: 60 },
      warningSeconds: { type: Number, default: 15 },
    },
    kitchen: {
      lateAfterMinutes: { type: Number, default: 10 },
    },
  },
  { timestamps: true },
);

export type SettingsDoc = InferSchemaType<typeof settingsSchema>;
export const Settings = model('Settings', settingsSchema);
