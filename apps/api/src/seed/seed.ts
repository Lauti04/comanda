import { getEnv } from '../config/env.js';
import { Category, Counter, Order, Product, Settings, Table, User } from '../models/index.js';
import { hashPassword } from '../services/auth.js';
import { DEMO_CATEGORIES, DEMO_SETTINGS, DEMO_TABLES, DEMO_USERS } from './demo-data.js';

/** Borra la carta, las mesas, los pedidos y la configuración, y carga la demo desde cero. */
export async function seedDemoData(): Promise<{
  categories: number;
  products: number;
  tables: number;
  users: number;
}> {
  await Promise.all([
    Category.deleteMany({}),
    Product.deleteMany({}),
    Table.deleteMany({}),
    Settings.deleteMany({}),
    Order.deleteMany({}),
    Counter.deleteMany({}),
    User.deleteMany({ email: { $in: DEMO_USERS.map((u) => u.email) } }),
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
  const users = await seedDemoUsers();

  return { categories: DEMO_CATEGORIES.length, products, tables: DEMO_TABLES.length, users };
}

/** Crea los usuarios de la demo con las contraseñas de la configuración (si las hay). */
async function seedDemoUsers(): Promise<number> {
  const env = getEnv();
  const passwords = { admin: env.DEMO_ADMIN_PASSWORD, kitchen: env.DEMO_KITCHEN_PASSWORD };
  let created = 0;
  for (const user of DEMO_USERS) {
    const password = passwords[user.role];
    if (!password) continue;
    await User.create({ ...user, passwordHash: await hashPassword(password) });
    created++;
  }
  return created;
}

/** Carga la demo solo si la base no tiene carta: así nunca pisa datos reales. */
export async function seedIfEmpty(): Promise<boolean> {
  if ((await Category.estimatedDocumentCount()) > 0) {
    // Base de una versión anterior, sin personal: se agregan los usuarios de la demo.
    if ((await User.estimatedDocumentCount()) === 0) await seedDemoUsers();
    return false;
  }
  await seedDemoData();
  return true;
}
