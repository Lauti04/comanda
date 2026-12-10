import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Escucha también en la red local: así se puede abrir la web desde el celular (http://IP-de-la-Mac:5173).
    host: true,
    // En desarrollo, /api va al servidor Express. En producción lo hace nginx.
    proxy: { '/api': 'http://localhost:4000' },
  },
});
