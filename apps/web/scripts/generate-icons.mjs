// Genera los íconos PNG de la app instalable a partir de un SVG. Uso: node apps/web/scripts/generate-icons.mjs
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const OUT = fileURLToPath(new URL('../public/', import.meta.url));

/** `scale` achica el dibujo: los íconos "maskable" necesitan margen porque el sistema los recorta. */
const svg = (radius, scale) => `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
    <rect width="64" height="64" rx="${radius}" fill="#c2410c"/>
    <g transform="translate(32 32) scale(${scale}) translate(-32 -32)">
      <path d="M18 22h28M18 32h28M18 42h18" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    </g>
  </svg>`;

const ICONS = [
  { file: 'icon-192.png', size: 192, radius: 14, scale: 1 },
  { file: 'icon-512.png', size: 512, radius: 14, scale: 1 },
  { file: 'icon-maskable-512.png', size: 512, radius: 0, scale: 0.8 },
  { file: 'apple-touch-icon.png', size: 180, radius: 0, scale: 0.9 },
];

const browser = await chromium.launch({ channel: 'chrome' });
for (const { file, size, radius, scale } of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${svg(radius, scale)}`);
  await page.screenshot({ path: OUT + file, omitBackground: true });
  await page.close();
}
await browser.close();
