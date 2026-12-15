import { defineConfig } from '@playwright/test';

const API_PORT = 4100;
const WEB_PORT = 5273;
/** Para probar contra algo ya levantado, por ejemplo Docker: E2E_URL=http://localhost:8080 */
const EXTERNAL_URL = process.env.E2E_URL;

/**
 * Tests de punta a punta sobre el build real de la web y la API real.
 * - npm run e2e: recorridos y accesibilidad.
 * - npm run screenshots: regenera las capturas del README.
 */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  // Todos comparten la misma base: se corren de a uno para que no se pisen.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: EXTERNAL_URL ?? `http://localhost:${WEB_PORT}`,
    channel: 'chrome', // usa el Chrome instalado, sin descargar otro navegador
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'e2e', testMatch: /.*\.e2e\.ts/ },
    { name: 'screenshots', testMatch: /screenshots\.ts/ },
  ],
  webServer: EXTERNAL_URL
    ? undefined
    : [
        {
          command: 'npx tsx e2e/start-api.ts',
          url: `http://localhost:${API_PORT}/api/health`,
          env: { PORT: String(API_PORT) },
          timeout: 120_000,
        },
        {
          command: `npm run build -w @comanda/web && npm run preview -w @comanda/web -- --port ${WEB_PORT} --strictPort`,
          url: `http://localhost:${WEB_PORT}`,
          env: { API_URL: `http://localhost:${API_PORT}` },
          timeout: 120_000,
        },
      ],
});
