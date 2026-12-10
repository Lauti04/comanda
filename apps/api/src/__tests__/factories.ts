import type { Express } from 'express';
import type { Types } from 'mongoose';
import request from 'supertest';
import { Category, Product, Table, User } from '../models/index.js';
import { hashPassword } from '../services/auth.js';

/** Atajos para crear datos en los tests con valores razonables por defecto. */

export function createCategory(overrides: Record<string, unknown> = {}) {
  return Category.create({ name: { es: 'Kebabs', en: 'Kebabs' }, ...overrides });
}

export function createProduct(categoryId: Types.ObjectId, overrides: Record<string, unknown> = {}) {
  return Product.create({
    categoryId,
    name: { es: 'Kebab', en: 'Kebab' },
    priceCents: 650,
    ...overrides,
  });
}

export function createTable(overrides: Record<string, unknown> = {}) {
  return Table.create({ number: 1, ...overrides });
}

export const TEST_PASSWORD = 'clave-de-prueba-123';

export async function createUser(
  role: 'admin' | 'kitchen' = 'admin',
  email = `${role}@test.local`,
) {
  return User.create({ email, role, passwordHash: await hashPassword(TEST_PASSWORD) });
}

/** Inicia sesión y devuelve la cookie para mandarla en las requests siguientes. */
export async function loginAs(app: Express, role: 'admin' | 'kitchen' = 'admin') {
  const user = await createUser(role);
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: TEST_PASSWORD });
  const cookie = res.get('Set-Cookie')?.[0];
  if (!cookie) throw new Error('El login no devolvió cookie');
  return cookie.split(';')[0]!;
}
