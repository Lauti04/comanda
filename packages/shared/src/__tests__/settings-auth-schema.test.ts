import { describe, expect, it } from 'vitest';
import { loginSchema } from '../schemas/auth.js';
import { settingsInputSchema } from '../schemas/settings.js';

const settings = {
  venueName: 'Comanda Burger & Kebab',
  primaryColor: '#ea580c',
  currency: 'EUR',
  timezone: 'Europe/Madrid',
  defaultLocale: 'es',
  acceptingOrders: true,
  serviceTypes: ['dine_in', 'takeaway'],
  reviewUrl: 'https://example.com/review',
  kiosk: { idleSeconds: 60, warningSeconds: 15 },
  kitchen: { lateAfterMinutes: 10 },
};

describe('settingsInputSchema', () => {
  it('acepta una configuración válida', () => {
    expect(settingsInputSchema.safeParse(settings).success).toBe(true);
  });

  it.each([
    ['color sin #', { primaryColor: 'ea580c' }],
    ['moneda en minúsculas', { currency: 'eur' }],
    ['zona horaria inventada', { timezone: 'Europe/Atlantis' }],
    ['sin tipos de servicio', { serviceTypes: [] }],
    ['aviso del tótem después del reinicio', { kiosk: { idleSeconds: 30, warningSeconds: 40 } }],
    ['enlace de reseña que no es http', { reviewUrl: 'ftp://example.com' }],
  ])('rechaza %s', (_caso, patch) => {
    expect(settingsInputSchema.safeParse({ ...settings, ...patch }).success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('normaliza el email', () => {
    expect(loginSchema.parse({ email: '  Admin@Comanda.Demo ', password: 'x' }).email).toBe(
      'admin@comanda.demo',
    );
  });

  it('rechaza un email inválido o una contraseña vacía', () => {
    expect(loginSchema.safeParse({ email: 'admin', password: 'x' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'admin@comanda.demo', password: '' }).success).toBe(
      false,
    );
  });
});
