import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * API para los tests de punta a punta: la misma de producción, sobre un MongoDB en memoria
 * recién cargado con la demo. Cada corrida arranca igual y no toca la base de desarrollo.
 */
const mongo = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongo.getUri('comanda');
await import('../apps/api/src/server.js');
