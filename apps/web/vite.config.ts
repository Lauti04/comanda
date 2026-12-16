import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registro simple, sin recargar la página sola: una versión nueva se usa en la próxima
      // visita y nunca interrumpe a alguien que está armando su pedido.
      injectRegister: 'script-defer',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Comanda',
        short_name: 'Comanda',
        description: 'Carta y autopedido para restaurantes, con tótem y pantalla de cocina.',
        lang: 'es',
        start_url: '/',
        display: 'standalone',
        background_color: '#fafaf9',
        theme_color: '#c2410c',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg}'],
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // Fotos subidas desde el panel: cada dirección tiene siempre el mismo contenido.
            urlPattern: ({ url }) => url.pathname.startsWith('/api/public/images/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'fotos',
              expiration: { maxEntries: 150 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            // Solo lo público y que cambia poco. Pedidos, sesión y panel nunca se guardan.
            urlPattern: ({ url }) => /^\/api\/public\/(settings|menu|tables\/)/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'carta',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 30, maxAgeSeconds: 7 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    // Escucha también en la red local: así se puede abrir la web desde el celular (http://IP-de-la-Mac:5173).
    host: true,
    // En desarrollo, /api va al servidor Express. En producción lo hace nginx.
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:4000' },
  },
});
