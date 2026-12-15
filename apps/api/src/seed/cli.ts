import { loadEnv } from '../config/env.js';
import { connectDb, disconnectDb } from '../db.js';
import { seedDemoData } from './seed.js';

// npm run seed: deja la base con los datos de la demo, borrando lo que hubiera.
const env = loadEnv();
await connectDb(env.MONGODB_URI);
const counts = await seedDemoData();
console.log(
  `Demo cargada: ${counts.categories} categorías, ${counts.products} productos, ${counts.tables} mesas, ${counts.users} usuarios, ${counts.orders} pedidos.`,
);
await disconnectDb();
