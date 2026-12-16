import { expect, test } from '@playwright/test';
import { addProduct, loginAs, sendOrder, VIEWPORTS } from './helpers';

test('del QR de la mesa a la cocina, en vivo', async ({ browser }) => {
  // Tres dispositivos distintos, cada uno con su propia sesión.
  const customer = await (await browser.newContext({ viewport: VIEWPORTS.mobile })).newPage();
  const kitchen = await (await browser.newContext({ viewport: VIEWPORTS.desktop })).newPage();
  const board = await (await browser.newContext({ viewport: VIEWPORTS.tv })).newPage();
  await loginAs(kitchen, 'kitchen', '/kitchen');
  await board.goto('/board');

  await customer.goto('/t/demo-mesa-04');
  await addProduct(customer, 'Dürüm', ['Ternera', 'Yogur y ajo']);
  await sendOrder(customer);

  await expect(customer.getByText('Tu pedido llegó a cocina.')).toBeVisible();
  const number = await customer.getByText(/^\d{3}$/).innerText();

  // Llega a la cocina sin recargar, con la mesa y las opciones.
  const ticket = kitchen.getByRole('article', { name: `Pedido ${number}` });
  await expect(ticket).toContainText('Mesa 4');
  await expect(ticket).toContainText('Ternera');

  // Menos de 5 s: tiene que llegar por el evento en vivo, no por la recarga de cada 30 s.
  const live = { timeout: 5_000 };
  await ticket.getByRole('button', { name: `Preparar: pedido ${number}` }).click();
  await expect(customer.getByText('Lo estamos preparando.')).toBeVisible(live);
  await expect(board.getByRole('region', { name: 'En preparación' })).toContainText(number, live);

  await ticket.getByRole('button', { name: `Listo: pedido ${number}` }).click();
  await expect(customer.getByText('¡Listo! Te lo llevamos a la mesa.')).toBeVisible(live);
  await expect(board.getByRole('region', { name: 'Listo para retirar' })).toContainText(
    number,
    live,
  );

  await ticket.getByRole('button', { name: `Entregado: pedido ${number}` }).click();
  await expect(customer.getByText('¡Buen provecho!')).toBeVisible(live);
  await expect(ticket).toBeHidden();
});

test('pedido para llevar desde el tótem', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.kiosk);
  await page.goto('/kiosk');

  await page.getByRole('button', { name: /Tocá para empezar/ }).click();
  await page.getByRole('button', { name: 'Para llevar' }).click();
  await addProduct(page, 'Agua');
  await sendOrder(page);

  await expect(page.getByText('¡Gracias! Tu pedido está en cocina')).toBeVisible();
  await expect(page.getByText(/^\d{3}$/)).toBeVisible();
  await page.getByRole('button', { name: 'Hacer otro pedido' }).click();
  await expect(page.getByRole('button', { name: /Tocá para empezar/ })).toBeVisible();
});

test('un producto agotado desde el panel no se puede pedir', async ({ page, browser }) => {
  await page.setViewportSize(VIEWPORTS.desktop);
  await loginAs(page, 'admin', '/admin');
  await page.getByRole('link', { name: 'Carta' }).click();
  const toggle = page.getByRole('switch', { name: 'Brownie disponible' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');

  const customer = await (await browser.newContext()).newPage();
  await customer.goto('/t/demo-mesa-01');
  await expect(customer.getByRole('button', { name: /^Brownie.*Agotado/ })).toBeDisabled();

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
});

test('la carta se puede ver sin conexión, pero el pedido avisa que no salió', async ({
  browser,
}) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.mobile });
  const page = await context.newPage();
  await page.goto('/t/demo-mesa-02');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload(); // ahora las respuestas pasan por el service worker y quedan guardadas
  await addProduct(page, 'Agua');

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(/Sin conexión/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Agua/ })).toBeVisible();
  await sendOrder(page);
  await expect(page.getByRole('alert')).toContainText('No hay conexión con el servidor');

  // Al volver la conexión, el carrito sigue ahí y el mismo botón lo envía.
  await context.setOffline(false);
  await page.getByRole('button', { name: /^Enviar pedido/ }).click();
  await expect(page.getByText('Tu pedido llegó a cocina.')).toBeVisible();
});

test('una foto subida desde el panel se ve en la carta', async ({ page, browser }) => {
  await page.setViewportSize(VIEWPORTS.desktop);
  await loginAs(page, 'admin', '/admin');
  await page.getByRole('link', { name: 'Carta' }).click();
  await page.getByRole('link', { name: /Baklava/ }).click();

  // Una foto grande: el navegador la tiene que achicar antes de subirla.
  const photo = await page.screenshot({ scale: 'device', fullPage: true });
  const uploaded = page.waitForRequest('**/api/admin/images');
  await page
    .getByLabel('Elegir una imagen')
    .setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: photo });
  expect((await uploaded).headers()['content-type']).toBe('image/webp');
  await expect(page.getByLabel(/Dirección de la imagen/).last()).toHaveValue(/^\/api\/public/);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page).toHaveURL('/admin/menu');

  const customer = await (await browser.newContext()).newPage();
  await customer.goto('/t/demo-mesa-01');
  const image = customer.getByRole('button', { name: /^Baklava/ }).locator('img');
  await image.scrollIntoViewIfNeeded();
  await expect(image).toHaveAttribute('src', /^\/api\/public\/images\//);
  await expect
    .poll(() =>
      image.evaluate((img: HTMLImageElement) => Math.max(img.naturalWidth, img.naturalHeight)),
    )
    .toBe(1200);
});

test('un usuario nuevo entra, y al borrarlo pierde el acceso', async ({ page, browser }) => {
  const email = `turno-${Date.now()}@test.local`;
  const password = 'clave-de-prueba';
  await page.setViewportSize(VIEWPORTS.desktop);
  await loginAs(page, 'admin', '/admin');
  await page.getByRole('link', { name: 'Personal' }).click();
  await page.getByRole('button', { name: 'Agregar usuario' }).click();
  const dialog = page.getByRole('dialog', { name: 'Agregar usuario' });
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByLabel('Contraseña').fill(password);
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText(email)).toBeVisible();

  const cook = await (await browser.newContext()).newPage();
  await cook.goto('/kitchen');
  await cook.getByLabel('Email').fill(email);
  await cook.getByLabel('Contraseña').fill(password);
  await cook.getByRole('button', { name: 'Entrar' }).click();
  await expect(cook.getByRole('heading', { name: 'Cocina' })).toBeVisible();

  await page.getByRole('button', { name: `Borrar ${email}` }).click();
  await page.getByRole('button', { name: 'Borrar', exact: true }).click();
  await expect(page.getByText(email)).toBeHidden();
  await cook.reload();
  await expect(cook.getByRole('heading', { name: 'Acceso del personal' })).toBeVisible();
});
