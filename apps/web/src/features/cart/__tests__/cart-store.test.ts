import { beforeEach, describe, expect, it } from 'vitest';
import { lineKey, useCartStore } from '../cart-store';

const store = () => useCartStore.getState();
const sel = (groupId: string, ...optionIds: string[]) => ({ groupId, optionIds });

beforeEach(() => {
  useCartStore.setState({ scope: null, lines: [] });
});

describe('lineKey', () => {
  it('no depende del orden en que se eligieron las opciones', () => {
    expect(lineKey('p', [sel('g1', 'a', 'b'), sel('g2', 'c')])).toBe(
      lineKey('p', [sel('g2', 'c'), sel('g1', 'b', 'a')]),
    );
  });

  it('distingue opciones diferentes', () => {
    expect(lineKey('p', [sel('g1', 'a')])).not.toBe(lineKey('p', [sel('g1', 'b')]));
  });
});

describe('carrito', () => {
  it('suma cantidades si se agrega el mismo producto con las mismas opciones', () => {
    store().add({ productId: 'p', quantity: 1, selections: [sel('g', 'a')] });
    store().add({ productId: 'p', quantity: 2, selections: [sel('g', 'a')] });

    expect(store().lines).toHaveLength(1);
    expect(store().lines[0]?.quantity).toBe(3);
  });

  it('crea otra línea si cambian las opciones', () => {
    store().add({ productId: 'p', quantity: 1, selections: [sel('g', 'a')] });
    store().add({ productId: 'p', quantity: 1, selections: [sel('g', 'b')] });

    expect(store().lines).toHaveLength(2);
  });

  it('no supera la cantidad máxima por línea', () => {
    store().add({ productId: 'p', quantity: 15, selections: [] });
    store().add({ productId: 'p', quantity: 15, selections: [] });

    expect(store().lines[0]?.quantity).toBe(20);
  });

  it('borra la línea al bajar la cantidad a 0', () => {
    store().add({ productId: 'p', quantity: 1, selections: [] });
    store().setQuantity(store().lines[0]!.key, 0);

    expect(store().lines).toEqual([]);
  });

  it('empieza vacío al cambiar de mesa o pasar al tótem', () => {
    store().setScope('table:mesa-1');
    store().add({ productId: 'p', quantity: 1, selections: [] });

    store().setScope('table:mesa-1');
    expect(store().lines).toHaveLength(1);

    store().setScope('table:mesa-2');
    expect(store().lines).toEqual([]);
  });

  it('se guarda en sessionStorage y no en localStorage', () => {
    store().add({ productId: 'p', quantity: 1, selections: [] });

    expect(sessionStorage.getItem('comanda.cart')).toContain('"productId":"p"');
    expect(localStorage.getItem('comanda.cart')).toBeNull();
  });
});
