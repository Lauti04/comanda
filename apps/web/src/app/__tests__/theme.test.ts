import { afterEach, describe, expect, it } from 'vitest';
import { applyTheme, contrastRatio, contrastText } from '../theme';

describe('contrastRatio', () => {
  it('da 21:1 entre blanco y negro y 1:1 entre colores iguales', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21);
    expect(contrastRatio('#c2410c', '#c2410c')).toBe(1);
  });
});

describe('contrastText', () => {
  it('elige texto blanco sobre colores oscuros y oscuro sobre colores claros', () => {
    expect(contrastText('#c2410c')).toBe('#ffffff'); // naranja de la demo
    expect(contrastText('#1d4ed8')).toBe('#ffffff'); // azul
    expect(contrastText('#fde047')).toBe('#1c1917'); // amarillo
    expect(contrastText('#ffffff')).toBe('#1c1917');
  });

  it('el color por defecto cumple el contraste mínimo de accesibilidad (AA)', () => {
    expect(contrastRatio('#c2410c', contrastText('#c2410c'))).toBeGreaterThanOrEqual(4.5);
  });
});

describe('applyTheme', () => {
  afterEach(() => document.documentElement.removeAttribute('style'));

  it('aplica el color de marca y su color de texto como variables CSS', () => {
    applyTheme('#fde047');

    const style = document.documentElement.style;
    expect(style.getPropertyValue('--color-brand')).toBe('#fde047');
    expect(style.getPropertyValue('--color-brand-contrast')).toBe('#1c1917');
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute(
      'content',
      '#fde047',
    );
  });
});
