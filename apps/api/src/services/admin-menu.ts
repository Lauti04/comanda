import type { AdminMenuResponse, CategoryInput, MenuProduct, ProductInput } from '@comanda/shared';
import { badRequest, HttpError, notFound } from '../errors.js';
import { Category, Product } from '../models/index.js';
import { deleteUnusedImages } from './images.js';
import { toMenuProduct } from './menu.js';
import { cleanText, optional } from './serialize.js';

const categoryNotFound = () => notFound('CATEGORY_NOT_FOUND', 'La categoría no existe');
const productNotFound = () => notFound('PRODUCT_NOT_FOUND', 'El producto no existe');

/** Carta completa para editar: a diferencia de la pública, incluye lo vacío y lo desactivado. */
export async function getAdminMenu(): Promise<AdminMenuResponse> {
  const [categories, products] = await Promise.all([
    Category.find().sort({ sortOrder: 1, _id: 1 }).lean(),
    Product.find().sort({ sortOrder: 1, _id: 1 }).lean(),
  ]);
  return {
    categories: categories.map((c) => ({
      id: String(c._id),
      name: cleanText(c.name),
      icon: optional(c.icon),
      active: c.active,
      products: products.filter((p) => String(p.categoryId) === String(c._id)).map(toMenuProduct),
    })),
  };
}

export async function createCategory(input: CategoryInput): Promise<{ id: string }> {
  const category = await Category.create({ ...input, sortOrder: await Category.countDocuments() });
  return { id: String(category._id) };
}

export async function updateCategory(id: string, input: CategoryInput): Promise<void> {
  const category = await Category.findById(id);
  if (!category) throw categoryNotFound();
  category.set({ ...input, icon: input.icon });
  await category.save();
}

/** Solo se borran categorías vacías: borrar la carta de golpe por error sería muy fácil. */
export async function deleteCategory(id: string): Promise<void> {
  if (await Product.exists({ categoryId: id })) {
    throw new HttpError(409, 'CATEGORY_NOT_EMPTY', 'Primero mové o borrá sus productos');
  }
  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) throw categoryNotFound();
}

async function assertCategoryExists(id: string) {
  if (!(await Category.exists({ _id: id }))) {
    throw badRequest('CATEGORY_NOT_FOUND', 'La categoría no existe');
  }
}

/**
 * Las opciones que ya existían conservan su _id: los carritos abiertos en ese momento
 * siguen siendo válidos después de editar el producto.
 */
function toDocument(input: ProductInput) {
  const { optionGroups, ...rest } = input;
  return {
    ...rest,
    // Explícitos para que, si no vienen, Mongoose borre el valor anterior.
    description: input.description,
    imageUrl: input.imageUrl,
    optionGroups: optionGroups.map(({ id, options, ...group }) => ({
      ...group,
      ...(id && { _id: id }),
      options: options.map(({ id: optionId, ...option }) => ({
        ...option,
        ...(optionId && { _id: optionId }),
      })),
    })),
  };
}

export async function createProduct(input: ProductInput): Promise<MenuProduct> {
  await assertCategoryExists(input.categoryId);
  const sortOrder = await Product.countDocuments({ categoryId: input.categoryId });
  const product = await Product.create({ ...toDocument(input), sortOrder });
  return toMenuProduct(product.toObject());
}

export async function updateProduct(id: string, input: ProductInput): Promise<MenuProduct> {
  await assertCategoryExists(input.categoryId);
  const product = await Product.findById(id);
  if (!product) throw productNotFound();
  product.set(toDocument(input));
  await product.save();
  await deleteUnusedImages();
  return toMenuProduct(product.toObject());
}

export async function setProductAvailability(id: string, available: boolean): Promise<void> {
  const result = await Product.updateOne({ _id: id }, { $set: { available } });
  if (result.matchedCount === 0) throw productNotFound();
}

/** Los pedidos guardan su propia copia del producto, así que borrarlo no afecta al historial. */
export async function deleteProduct(id: string): Promise<void> {
  const deleted = await Product.findByIdAndDelete(id);
  if (!deleted) throw productNotFound();
  await deleteUnusedImages();
}

/** Guarda el orden de la lista: la posición de cada id pasa a ser su sortOrder. */
export async function reorder(kind: 'categories' | 'products', ids: string[]): Promise<void> {
  const operations = ids.map((id, sortOrder) => ({
    updateOne: { filter: { _id: id }, update: { $set: { sortOrder } } },
  }));
  if (kind === 'categories') await Category.bulkWrite(operations);
  else await Product.bulkWrite(operations);
}
