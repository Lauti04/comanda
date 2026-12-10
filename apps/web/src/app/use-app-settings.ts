import type { PublicSettings } from '@comanda/shared';
import { useSettings } from '../lib/queries';

/**
 * Ajustes del local dentro de las pantallas. RootLayout ya garantiza que están cargados,
 * así las pantallas no tienen que manejar el caso "todavía no hay ajustes".
 */
export function useAppSettings(): PublicSettings {
  const { data } = useSettings();
  if (!data) throw new Error('useAppSettings se usó fuera de RootLayout');
  return data;
}
