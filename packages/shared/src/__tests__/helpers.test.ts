import { describe, expect, it } from 'vitest';
import { localize } from '../i18n.js';
import { formatPrice } from '../money.js';
import { canTransition, isActiveStatus, nextStatus } from '../order-status.js';

describe('estados del pedido', () => {
  it('sigue el camino normal', () => {
    expect(nextStatus('received')).toBe('preparing');
    expect(nextStatus('preparing')).toBe('ready');
    expect(nextStatus('ready')).toBe('completed');
    expect(nextStatus('completed')).toBeNull();
  });

  it('permite volver un paso atrás y cancelar un pedido activo', () => {
    expect(canTransition('ready', 'preparing')).toBe(true);
    expect(canTransition('preparing', 'cancelled')).toBe(true);
  });

  it('no permite saltar pasos ni reabrir pedidos terminados', () => {
    expect(canTransition('received', 'ready')).toBe(false);
    expect(canTransition('completed', 'received')).toBe(false);
    expect(canTransition('cancelled', 'preparing')).toBe(false);
  });

  it('distingue pedidos activos', () => {
    expect(isActiveStatus('ready')).toBe(true);
    expect(isActiveStatus('completed')).toBe(false);
  });
});

describe('localize', () => {
  it('usa el idioma pedido, después el de respaldo y después cualquiera', () => {
    expect(localize({ es: 'Patatas', en: 'Fries' }, 'en')).toBe('Fries');
    expect(localize({ es: 'Patatas' }, 'en')).toBe('Patatas');
    expect(localize({ en: 'Fries' }, 'es')).toBe('Fries');
    expect(localize({}, 'es')).toBe('');
  });
});

describe('formatPrice', () => {
  // Intl usa espacios no separables; se normalizan para comparar.
  const normalize = (s: string) => s.replace(/\s/g, ' ');

  it('formatea céntimos según el idioma', () => {
    expect(normalize(formatPrice(1250, 'EUR', 'es-ES'))).toBe('12,50 €');
    expect(formatPrice(1250, 'EUR', 'en-GB')).toBe('€12.50');
    expect(formatPrice(999, 'USD', 'en-US')).toBe('$9.99');
  });
});
