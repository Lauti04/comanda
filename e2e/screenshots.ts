import { expect, test, type Page } from '@playwright/test';
import { addProduct, loginAs, VIEWPORTS } from './helpers';

/** Capturas del README. Se regeneran con `npm run screenshots`. */
const capture = (page: Page, name: string) =>
  page.screenshot({ path: `docs/screenshots/${name}.png`, animations: 'disabled' });

/** Las fotos de la carta cargan a medida que aparecen: se espera a las que están a la vista. */
async function imagesLoaded(page: Page) {
  await page.waitForFunction(() =>
    [...document.images].every(
      (img) => img.complete || img.getBoundingClientRect().top > window.innerHeight,
    ),
  );
}

/** Vuelve arriba y espera a que se vaya el aviso de "Agregaste…". */
async function settle(page: Page) {
  await expect(page.getByText(/^Agregaste/)).toBeHidden();
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  // La categoría marcada en la navegación se actualiza un instante después del scroll.
  await page.waitForTimeout(400);
  await imagesLoaded(page);
}

test.describe('celular', () => {
  test.use({ viewport: VIEWPORTS.mobile, deviceScaleFactor: 2 });

  test('carta, producto y seguimiento', async ({ page }) => {
    await page.goto('/t/demo-mesa-07');
    await addProduct(page, 'Dürüm', ['Ternera']);
    await settle(page);
    await capture(page, 'mobile-menu');

    await page.getByRole('button', { name: /^Doble cheese/ }).click();
    await expect(page.getByRole('dialog', { name: 'Doble cheese' })).toBeVisible();
    await imagesLoaded(page);
    await capture(page, 'mobile-product');
  });

  test('pedido enviado', async ({ page }) => {
    await page.goto('/t/demo-mesa-07');
    await addProduct(page, 'Margarita');
    await page.getByRole('button', { name: /Ver pedido/ }).click();
    await page.getByRole('button', { name: 'Revisar y enviar' }).click();
    await page.getByRole('button', { name: /^Enviar pedido/ }).click();
    await expect(page.getByText('Tu pedido llegó a cocina.')).toBeVisible();
    await capture(page, 'mobile-order');
  });
});

test('tablet', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.tablet);
  await page.goto('/t/demo-mesa-07');
  await page.getByRole('button', { name: /^Clásica/ }).waitFor();
  await imagesLoaded(page);
  await capture(page, 'tablet-menu');
});

test('tótem', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.kiosk);
  await page.goto('/kiosk');
  const start = page.getByRole('button', { name: /Tocá para empezar/ });
  await start.waitFor();
  await imagesLoaded(page);
  await capture(page, 'kiosk-welcome');
  await start.click();
  await page.getByRole('button', { name: 'Comer aquí' }).click();
  await addProduct(page, 'Doble cheese');
  await settle(page);
  await capture(page, 'kiosk-menu');
});

test('cocina', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.desktop);
  await loginAs(page, 'kitchen', '/kitchen');
  await page.getByRole('article').first().waitFor();
  await page.mouse.move(0, 0);
  await capture(page, 'kitchen');
});

test('retiro', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.tv);
  await page.goto('/board');
  await expect(page.getByRole('region', { name: 'Listo para retirar' })).toContainText('005');
  await capture(page, 'board');
});

test('administración', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.desktop);
  await loginAs(page, 'admin', '/admin');
  await page.getByText('Facturación').waitFor();
  await capture(page, 'admin-orders');
  await page.getByRole('link', { name: 'Carta' }).click();
  await page.getByRole('switch').first().waitFor();
  await imagesLoaded(page);
  await capture(page, 'admin-menu');
  await page.getByRole('link', { name: 'Mesas' }).click();
  await page.getByText('Mesa 1', { exact: true }).waitFor();
  await capture(page, 'admin-tables');
});
