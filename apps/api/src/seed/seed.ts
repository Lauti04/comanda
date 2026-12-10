import { Category, Counter, Order, Product, Settings, Table } from '../models/index.js';
import { DEMO_CATEGORIES, DEMO_SETTINGS, DEMO_TABLES } from './demo-data.js';

/** Borra la carta, las mesas, los pedidos y la configuración, y carga la demo desde cero. */
export async function seedDemoData(): Promise<{
  categories: number;
  products: number;
  tables: number;
}> {
  await Promise.all([
    Category.deleteMany({}),
    Product.deleteMany({}),
    Table.deleteMany({}),
    Settings.deleteMany({}),
    Order.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  await Settings.create({ key: 'main', ...DEMO_SETTINGS });

  let products = 0;
  for (const [index, seedCategory] of DEMO_CATEGORIES.entries()) {
    const category = await Category.create({
      name: seedCategory.name,
      icon: seedCategory.icon,
      sortOrder: index,
    });
    await Product.insertMany(
      seedCategory.products.map(({ image, ...product }, sortOrder) => ({
        ...product,
        categoryId: category._id,
        imageUrl: `/images/menu/${image}.svg`,
        sortOrder,
      })),
    );
    products += seedCategory.products.length;
  }

  await Table.insertMany(DEMO_TABLES);

  return { categories: DEMO_CATEGORIES.length, products, tables: DEMO_TABLES.length };
}

/** Carga la demo solo si la base no tiene carta: así nunca pisa datos reales. */
export async function seedIfEmpty(): Promise<boolean> {
  if ((await Category.estimatedDocumentCount()) > 0) return false;
  await seedDemoData();
  return true;
}
