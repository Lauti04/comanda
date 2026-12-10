import { defineConfig } from 'vitest/config';

// Cada workspace tiene su propio vitest.config.ts; desde la raíz se corren todos juntos.
export default defineConfig({
  test: {
    projects: ['packages/*', 'apps/*'],
    passWithNoTests: true,
  },
});
