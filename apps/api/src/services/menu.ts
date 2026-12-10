import type { Allergen, MenuProduct, MenuResponse, ProductTag } from '@comanda/shared';
import type { Types } from 'mongoose';
import { Category, Product } from '../models/index.js';
import { cleanText, optional } from './serialize.js';

type LeanProduct = Awaited<ReturnType<typeof findProducts>>[number];

const findProducts = (categoryIds: Types.ObjectId[]) =>
  Product.find({ categoryId: { $in: categoryIds } })
    .sort({ sortOrder: 1, _id: 1 })
    .lean();

export function toMenuProduct(p: LeanProduct): MenuProduct {
  return {
    id: String(p._id),
    categoryId: String(p.categoryId),
    name: cleanText(p.name),
    description: p.description ? cleanText(p.description) : undefined,
    priceCents: p.priceCents,
    imageUrl: optional(p.imageUrl),
    allergens: p.allergens as Allergen[],
    tags: p.tags as ProductTag[],
    available: p.available,
    optionGroups: p.optionGroups.map((g) => ({
      id: String(g._id),
      name: cleanText(g.name),
      minSelect: g.minSelect,
      maxSelect: g.maxSelect,
      options: g.options.map((o) => ({
        id: String(o._id),
        name: cleanText(o.name),
        priceDeltaCents: o.priceDeltaCents,
        available: o.available,
      })),
    })),
  };
}

/**
 * Carta pública: categorías activas con sus productos, ordenadas.
 * Los productos agotados se incluyen (marcados con available: false) para que el cliente
 * vea que existen; las categorías sin productos no se muestran.
 */
export async function getPublicMenu(): Promise<MenuResponse> {
  const categories = await Category.find({ active: true }).sort({ sortOrder: 1, _id: 1 }).lean();
  const products = await findProducts(categories.map((c) => c._id));

  return {
    categories: categories
      .map((c) => ({
        id: String(c._id),
        name: cleanText(c.name),
        icon: optional(c.icon),
        products: products.filter((p) => String(p.categoryId) === String(c._id)).map(toMenuProduct),
      }))
      .filter((c) => c.products.length > 0),
  };
}
