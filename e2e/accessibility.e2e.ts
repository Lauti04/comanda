import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { loginAs, VIEWPORTS } from './helpers';

/** Revisa la pantalla con axe: contraste, nombres accesibles, estructura, etc. (WCAG 2.1 AA). */
async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const summary = violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
  );
  expect(summary).toEqual([]);
}

/**
 * La política de seguridad (CSP) no tiene que bloquear nada propio. Solo prueba algo contra un
 * servidor que la envía: ver E2E_URL en playwright.config.ts.
 */
test('la política de seguridad no bloquea nada de la app', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) violations.push(message.text());
  });
  for (const path of ['/', '/t/demo-mesa-01', '/kiosk', '/board']) {
    await page.goto(path, { waitUntil: 'load' });
    await expect(page.getByText('Comanda Burger & Kebab').first()).toBeVisible();
  }
  await loginAs(page, 'admin', '/admin/settings');
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
  expect(violations).toEqual([]);
});

// Sin animaciones: a mitad de una transición el contraste medido no es el real.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const PUBLIC_SCREENS = [
  { path: '/', ready: 'Autopedido para cualquier restaurante', viewport: VIEWPORTS.desktop },
  { path: '/t/demo-mesa-01', ready: 'Hamburguesas', viewport: VIEWPORTS.mobile },
  { path: '/t/demo-mesa-01', ready: 'Hamburguesas', viewport: VIEWPORTS.desktop },
  { path: '/login', ready: 'Acceso del personal', viewport: VIEWPORTS.mobile },
];

for (const { path, ready, viewport } of PUBLIC_SCREENS) {
  test(`${path} a ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto(path);
    await expect(page.getByRole('heading', { name: ready }).first()).toBeVisible();
    await expectAccessible(page);
  });
}

test('detalle de un producto', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.mobile);
  await page.goto('/t/demo-mesa-01');
  await page.getByRole('button', { name: /^Dürüm/ }).click();
  await expect(page.getByRole('dialog', { name: 'Dürüm' })).toBeVisible();
  await expectAccessible(page);
});

test('pantalla de retiro', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.tv);
  await page.goto('/board');
  await expect(page.getByRole('region', { name: 'Listo para retirar' })).toBeVisible();
  await expectAccessible(page);
});

test('tótem', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.kiosk);
  await page.goto('/kiosk');
  await page.getByRole('button', { name: /Tocá para empezar/ }).waitFor();
  await expectAccessible(page);
  await page.getByRole('button', { name: /Tocá para empezar/ }).click();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Comer aquí' }).click();
  await page.getByRole('button', { name: /^Agua/ }).waitFor();
  await expectAccessible(page);
});

test('cocina', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.desktop);
  await loginAs(page, 'kitchen', '/kitchen');
  await expect(page.getByRole('article').first()).toBeVisible();
  await expectAccessible(page);
});

test('panel de administración', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.desktop);
  await loginAs(page, 'admin', '/admin');
  for (const name of ['Pedidos', 'Carta', 'Mesas', 'Personal', 'Ajustes']) {
    await page.getByRole('navigation').getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expectAccessible(page);
  }
  await page.getByRole('navigation').getByRole('link', { name: 'Carta' }).click();
  await page.getByRole('link', { name: /Dürüm/ }).click();
  await expect(page.getByRole('heading', { name: 'Editar producto' })).toBeVisible();
  await expectAccessible(page);
});
