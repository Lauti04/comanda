import type { RouteObject } from 'react-router';
import { LoginPage } from '../features/auth/login-page';
import { RequireRole } from '../features/auth/require-role';
import { KitchenPage } from '../features/kitchen/kitchen-page';
import { LandingPage } from '../features/landing/landing-page';
import { OrderPage } from '../features/order/order-page';
import { TablePage } from '../features/table/table-page';
import { RootLayout } from './root-layout';
import { ComingSoonPage, NotFoundPage, RouteErrorPage } from './simple-pages';

/**
 * Mapa de pantallas. Las que todavía no existen muestran un "en construcción"
 * para que los enlaces de la portada funcionen desde el primer día.
 */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 't/:code', element: <TablePage /> },
      {
        path: 'kiosk',
        element: <ComingSoonPage title={(t) => t('landing.screens.kiosk.title')} />,
      },
      { path: 'order/:id', element: <OrderPage /> },
      { path: 'login', element: <LoginPage /> },
      {
        element: <RequireRole roles={['admin', 'kitchen']} />,
        children: [{ path: 'kitchen', element: <KitchenPage /> }],
      },
      {
        path: 'board',
        element: <ComingSoonPage title={(t) => t('landing.screens.board.title')} />,
      },
      {
        path: 'admin/*',
        element: <ComingSoonPage title={(t) => t('landing.screens.admin.title')} />,
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
