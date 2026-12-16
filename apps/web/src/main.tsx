import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { routes } from './app/routes';
import './i18n';
import './index.css';
import { createQueryClient } from './lib/queries';

// Zod prueba si puede generar código con `new Function`, y la política de seguridad (CSP) lo
// bloquea y lo anota como error en la consola. Esta es su opción para no intentarlo. Va en
// globalThis porque importar Zod acá lo sumaría a la descarga de quien solo viene a pedir.
(globalThis as { __zod_globalConfig?: { jitless: boolean } }).__zod_globalConfig = {
  jitless: true,
};

const queryClient = createQueryClient();
const router = createBrowserRouter(routes);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
