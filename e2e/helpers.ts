import { expect, type Page } from '@playwright/test';

export const VIEWPORTS = {
  mobile: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  kiosk: { width: 1080, height: 1920 },
  desktop: { width: 1440, height: 900 },
  tv: { width: 1920, height: 1080 },
} as const;

// Credenciales de la demo, las mismas de .env.example.
const USERS = {
  admin: { email: 'admin@comanda.demo', password: 'demo-admin-1234' },
  kitchen: { email: 'cocina@comanda.demo', password: 'demo-cocina-1234' },
} as const;

/** Entra por el formulario y espera a que cargue la pantalla pedida. */
export async function loginAs(page: Page, role: keyof typeof USERS, path: string) {
  await page.goto(path);
  await page.getByLabel('Email').fill(USERS[role].email);
  await page.getByLabel('Contraseña').fill(USERS[role].password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(path);
}

/** Agrega un producto con las opciones indicadas, desde la carta de la mesa o del tótem. */
export async function addProduct(page: Page, product: string, options: string[] = []) {
  await page.getByRole('button', { name: new RegExp(`^${product}\\s`) }).click();
  const dialog = page.getByRole('dialog', { name: product });
  for (const option of options) await dialog.getByLabel(option).first().check();
  await dialog.getByRole('button', { name: /^Agregar/ }).click();
  await expect(dialog).toBeHidden();
}

/** Abre el carrito y envía el pedido. */
export async function sendOrder(page: Page) {
  await page.getByRole('button', { name: /Ver pedido/ }).click();
  await page
    .getByRole('dialog', { name: 'Tu pedido' })
    .getByRole('button', { name: 'Revisar y enviar' })
    .click();
  await page.getByRole('button', { name: /^Enviar pedido/ }).click();
}
