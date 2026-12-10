import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { connectDb, disconnectDb } from './db.js';
import { seedIfEmpty } from './seed/seed.js';

const env = loadEnv();

await connectDb(env.MONGODB_URI);
console.log('Conectado a MongoDB');

if (env.SEED_ON_START && (await seedIfEmpty())) {
  console.log('Base vacía: se cargaron los datos de la demo');
}

const server = createApp({ trustProxy: env.TRUST_PROXY }).listen(env.PORT, () => {
  console.log(`API escuchando en http://localhost:${env.PORT}`);
});

// Cierre ordenado (Docker manda SIGTERM al parar el contenedor).
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    // Las conexiones SSE no terminan nunca por su cuenta: se cierran a mano.
    server.closeAllConnections();
  });
}
