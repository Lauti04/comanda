import { useEffect } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { FullPageError, FullPageLoader } from '../components/ui/full-page-state';
import { detectLocale, hasStoredLocale, setLocale } from '../i18n';
import { useSettings } from '../lib/queries';
import { OfflineBanner } from './offline-banner';
import { applyTheme } from './theme';

/**
 * Layout raíz: carga los ajustes del local antes de mostrar cualquier pantalla,
 * aplica su color de marca y su idioma por defecto.
 */
export function RootLayout() {
  const settings = useSettings();
  const data = settings.data;

  useEffect(() => {
    if (!data) return;
    applyTheme(data.primaryColor);
    document.title = data.venueName;
    // Si el usuario nunca eligió idioma, se usa el del navegador o, si no está soportado, el del local.
    if (!hasStoredLocale()) setLocale(detectLocale(data.defaultLocale), false);
  }, [data]);

  if (settings.isPending) return <FullPageLoader />;
  if (settings.isError) {
    return <FullPageError error={settings.error} onRetry={() => void settings.refetch()} />;
  }

  return (
    <>
      <OfflineBanner />
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
