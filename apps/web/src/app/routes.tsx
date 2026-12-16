import type { RouteObject } from 'react-router';
import { FullPageLoader } from '../components/ui/full-page-state';
import { RequireRole } from '../features/auth/require-role';
import { LandingPage } from '../features/landing/landing-page';
import { OrderPage } from '../features/order/order-page';
import { TablePage } from '../features/table/table-page';
import { RootLayout } from './root-layout';
import { NotFoundPage, RouteErrorPage } from './simple-pages';

/**
 * Mapa de pantallas. Las del local (tótem, cocina, retiro y panel) se descargan aparte, con
 * `lazy`: quien escanea el QR desde el celular solo baja la carta y el seguimiento.
 */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <FullPageLoader />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 't/:code', element: <TablePage /> },
      {
        path: 'kiosk',
        lazy: async () => ({ Component: (await import('../features/kiosk/kiosk-page')).KioskPage }),
      },
      { path: 'order/:id', element: <OrderPage /> },
      {
        path: 'login',
        lazy: async () => ({ Component: (await import('../features/auth/login-page')).LoginPage }),
      },
      {
        element: <RequireRole roles={['admin', 'kitchen']} />,
        children: [
          {
            path: 'kitchen',
            lazy: async () => ({
              Component: (await import('../features/kitchen/kitchen-page')).KitchenPage,
            }),
          },
        ],
      },
      {
        path: 'board',
        lazy: async () => ({ Component: (await import('../features/board/board-page')).BoardPage }),
      },
      {
        element: <RequireRole roles={['admin']} />,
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
                path: 'staff',
                lazy: async () => ({
                  Component: (await import('../features/admin/staff-page')).StaffPage,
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
