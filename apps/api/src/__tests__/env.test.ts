import { afterAll, describe, expect, it, vi } from 'vitest';
import { loadEnv } from '../config/env.js';

const production = { NODE_ENV: 'production' };

describe('configuración', () => {
  // loadEnv guarda la última configuración: se vuelve a la de los tests.
  afterAll(() => void loadEnv());

  it('en producción sin JWT_SECRET usa uno aleatorio distinto en cada arranque y avisa', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const first = loadEnv({ ...production, JWT_SECRET: '' });
    const second = loadEnv(production);

    expect(first.JWT_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(first.JWT_SECRET).not.toBe(second.JWT_SECRET);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('en producción rechaza el secreto de desarrollo', () => {
    const { JWT_SECRET } = loadEnv({ NODE_ENV: 'development' });
    expect(() => loadEnv({ ...production, JWT_SECRET })).toThrow(/JWT_SECRET/);
  });

  it('la cookie es solo HTTPS en producción, salvo que se indique lo contrario', () => {
    const JWT_SECRET = 'x'.repeat(40);
    expect(loadEnv({ ...production, JWT_SECRET }).COOKIE_SECURE).toBe(true);
    expect(loadEnv({ ...production, JWT_SECRET, COOKIE_SECURE: 'false' }).COOKIE_SECURE).toBe(
      false,
    );
    expect(loadEnv({}).COOKIE_SECURE).toBe(false);
  });

  it('en producción no inventa contraseñas de demo', () => {
    const env = loadEnv({ ...production, JWT_SECRET: 'x'.repeat(40), DEMO_ADMIN_PASSWORD: '' });
    expect(env.DEMO_ADMIN_PASSWORD).toBeUndefined();
  });

  it('dice qué variable está mal', () => {
    expect(() => loadEnv({ PORT: 'abc' })).toThrow(/PORT/);
  });
});
