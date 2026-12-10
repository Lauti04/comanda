import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'api',
    environment: 'node',
    // Levanta un MongoDB en memoria por archivo de test: no hace falta Docker para correrlos.
    setupFiles: ['./src/__tests__/setup.ts'],
    // La primera vez mongodb-memory-server descarga el binario de MongoDB.
    hookTimeout: 120_000,
  },
});
