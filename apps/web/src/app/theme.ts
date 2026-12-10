/** Luminancia relativa según WCAG 2.x, para un color hexadecimal #rrggbb. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

const LIGHT_TEXT = '#ffffff';
const DARK_TEXT = '#1c1917';

/** Texto blanco u oscuro, el que se lea mejor sobre el color de marca. */
export function contrastText(background: string): string {
  return contrastRatio(background, LIGHT_TEXT) >= contrastRatio(background, DARK_TEXT)
    ? LIGHT_TEXT
    : DARK_TEXT;
}

/** Aplica el color del local a toda la app y a la barra del navegador en el celular. */
export function applyTheme(primaryColor: string): void {
  const root = document.documentElement;
  root.style.setProperty('--color-brand', primaryColor);
  root.style.setProperty('--color-brand-contrast', contrastText(primaryColor));

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.append(meta);
  }
  meta.content = primaryColor;
}
