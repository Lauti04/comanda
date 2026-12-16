import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../lib/api';

/** Errores de la API que tienen una explicación propia. */
const KNOWN_ERRORS = [
  'CATEGORY_NOT_EMPTY',
  'TABLE_NUMBER_TAKEN',
  'EMAIL_TAKEN',
  'UNSUPPORTED_IMAGE',
  'TOO_LARGE',
  'DEMO_LOCKED',
] as const;

/** Error de una acción del panel, con un mensaje propio para los casos esperables. */
export function AdminError({ error }: { error: unknown }) {
  const { t } = useTranslation();
  if (!error) return null;
  const code = error instanceof ApiError ? error.code : '';
  const known = KNOWN_ERRORS.find((value) => value === code);
  const message = known
    ? t(`admin.errors.${known}`)
    : t(code === 'NETWORK_ERROR' ? 'errors.network' : 'errors.generic');
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-red-800">
      <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {message}
    </p>
  );
}
