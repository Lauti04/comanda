import { randomBytes } from 'node:crypto';
import { getEnv } from '../config/env.js';
import {
  Category,
  Counter,
  Image,
  Order,
  Product,
  Settings,
  Table,
  User,
} from '../models/index.js';
import { hashPassword } from '../services/auth.js';
import { toMenuProduct } from '../services/menu.js';
import { createOrder } from '../services/orders.js';
import {
  DEMO_CATEGORIES,
  DEMO_ORDERS,
  DEMO_SETTINGS,
  DEMO_TABLES,
  DEMO_USERS,
} from './demo-data.js';

/** Borra la carta, las mesas, los pedidos y la configuración, y carga la demo desde cero. */
export async function seedDemoData(): Promise<{
  categories: number;
  products: number;
  tables: number;
  users: number;
  orders: number;
}> {
  await Promise.all([
    Category.deleteMany({}),
    Product.deleteMany({}),
    Table.deleteMany({}),
    Settings.deleteMany({}),
    Order.deleteMany({}),
    Counter.deleteMany({}),
    Image.deleteMany({}),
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
  await seedDemoOrders();

  return {
    categories: DEMO_CATEGORIES.length,
    products,
    tables: DEMO_TABLES.length,
    users,
    orders: DEMO_ORDERS.length,
  };
}

/**
 * Crea los pedidos con el mismo servicio que usa la API (precio, número del día y reglas de
 * opciones incluidos) y después ajusta su estado y su hora.
 */
async function seedDemoOrders(): Promise<void> {
  const products = new Map((await Product.find().lean()).map((p) => [p.name.es, toMenuProduct(p)]));

  for (const { table, status, minutesAgo, items } of DEMO_ORDERS) {
    const { response } = await createOrder({
      ...(table
        ? {
            channel: 'qr',
            serviceType: 'dine_in',
            tableCode: DEMO_TABLES.find((t) => t.number === table)?.code,
          }
        : { channel: 'kiosk', serviceType: 'takeaway' }),
      items: items.map(([name, quantity]) => {
        const product = products.get(name);
        if (!product) throw new Error(`El producto de ejemplo "${name}" no está en la carta`);
        const required = product.optionGroups.filter((group) => group.minSelect > 0);
        return {
          productId: product.id,
          quantity,
          selections: required.map((group) => ({
            groupId: group.id,
            optionIds: group.options
              .filter((option) => option.available)
              .slice(0, group.minSelect)
              .map((option) => option.id),
          })),
        };
      }),
    });

    const at = new Date(Date.now() - minutesAgo * 60_000);
    await Order.updateOne(
      { _id: response.order.id },
      {
        $set: { status, createdAt: at },
        ...(status !== 'received' && { $push: { statusHistory: { status, at: new Date() } } }),
      },
      { timestamps: false, overwriteImmutable: true },
    );
  }
}

/**
 * Crea los usuarios de la demo con las contraseñas de la configuración (si las hay). Si ya
 * existen los actualiza, sin cambiarles el id: así no se corta la sesión de quien está probando.
 */
async function seedDemoUsers(): Promise<number> {
  const env = getEnv();
  const passwords = { admin: env.DEMO_ADMIN_PASSWORD, kitchen: env.DEMO_KITCHEN_PASSWORD };
  let created = 0;
  for (const user of DEMO_USERS) {
    // En la demo pública se entra con un botón: sin contraseña configurada, va una que nadie sabe.
    const password =
      passwords[user.role] ?? (env.DEMO_MODE ? randomBytes(24).toString('base64url') : undefined);
    if (!password) continue;
    await User.updateOne(
      { email: user.email },
      { $set: { role: user.role, passwordHash: await hashPassword(password) } },
      { upsert: true },
    );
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
