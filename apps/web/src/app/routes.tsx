import type { RouteObject } from 'react-router';
import { FullPageLoader } from '../components/ui/full-page-state';
import { LoginPage } from '../features/auth/login-page';
import { RequireRole } from '../features/auth/require-role';
import { BoardPage } from '../features/board/board-page';
import { KioskPage } from '../features/kiosk/kiosk-page';
import { KitchenPage } from '../features/kitchen/kitchen-page';
import { LandingPage } from '../features/landing/landing-page';
import { OrderPage } from '../features/order/order-page';
import { TablePage } from '../features/table/table-page';
import { RootLayout } from './root-layout';
import { NotFoundPage, RouteErrorPage } from './simple-pages';

/** Mapa de pantallas. */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <FullPageLoader />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 't/:code', element: <TablePage /> },
      { path: 'kiosk', element: <KioskPage /> },
      { path: 'order/:id', element: <OrderPage /> },
      { path: 'login', element: <LoginPage /> },
      {
        element: <RequireRole roles={['admin', 'kitchen']} />,
        children: [{ path: 'kitchen', element: <KitchenPage /> }],
      },
      { path: 'board', element: <BoardPage /> },
      {
        element: <RequireRole roles={['admin']} />,
        // El panel se descarga aparte: quien solo viene a pedir desde el celular no lo baja.
        children: [
          {
            path: 'admin',
            lazy: async () => ({
              Component: (await import('../features/admin/admin-layout')).AdminLayout,
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('../features/admin/orders-page')).OrdersPage,
                }),
              },
              {
                path: 'menu',
                lazy: async () => ({
                  Component: (await import('../features/admin/menu-page')).AdminMenuPage,
                }),
              },
              {
                path: 'menu/products/:id',
                lazy: async () => ({
                  Component: (await import('../features/admin/product-page')).ProductPage,
                }),
              },
              {
                path: 'tables',
                lazy: async () => ({
                  Component: (await import('../features/admin/tables-page')).TablesPage,
                }),
              },
              {
                path: 'settings',
                lazy: async () => ({
                  Component: (await import('../features/admin/settings-page')).SettingsPage,
                }),
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
