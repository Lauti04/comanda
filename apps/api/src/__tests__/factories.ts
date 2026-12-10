import type { Types } from 'mongoose';
import { Category, Product, Table } from '../models/index.js';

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
