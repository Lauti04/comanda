import type { RouteObject } from 'react-router';
import { LandingPage } from '../features/landing/landing-page';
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
      {
        path: 't/:code',
        element: <ComingSoonPage title={(t) => t('landing.screens.qr.title')} />,
      },
      {
        path: 'kiosk',
        element: <ComingSoonPage title={(t) => t('landing.screens.kiosk.title')} />,
      },
      {
        path: 'order/:id',
        element: <ComingSoonPage title={(t) => t('landing.screens.qr.title')} />,
      },
      {
        path: 'kitchen',
        element: <ComingSoonPage title={(t) => t('landing.screens.kitchen.title')} />,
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
