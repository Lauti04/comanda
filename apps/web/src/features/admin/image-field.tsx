import { IMAGE_TYPES, type UploadedImage } from '@comanda/shared';
import { useMutation } from '@tanstack/react-query';
import { ImageOff, Trash2, Upload } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSettings } from '../../app/use-app-settings';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/form';
import { ApiError, apiFetch } from '../../lib/api';
import { resizeImage } from '../../lib/resize-image';
import { AdminError } from './admin-error';

async function uploadImage(file: File): Promise<string> {
  const image = await resizeImage(file);
  if (!image) throw new ApiError(0, 'UNSUPPORTED_IMAGE', 'El archivo no es una imagen');
  const { url } = await apiFetch<UploadedImage>('/api/admin/images', {
    method: 'POST',
    headers: { 'Content-Type': image.type },
    body: image,
  });
  return url;
}

/** Imagen con vista previa: se sube un archivo o se pega una dirección. */
export function ImageField({
  label,
  hint,
  error,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const { t } = useTranslation();
  const demo = Boolean(useAppSettings().demo);
  const input = useRef<HTMLInputElement>(null);
  const upload = useMutation({ mutationFn: uploadImage, onSuccess: onChange });

  return (
    <div role="group" aria-label={label} className="space-y-3">
      <div className="flex items-center gap-4">
        <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-stone-100 text-stone-500 ring-1 ring-stone-200">
          {value && !error ? (
            <img key={value} src={value} alt="" className="size-full object-cover" />
          ) : (
            <ImageOff aria-hidden className="size-7" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept={IMAGE_TYPES.join(',')}
            aria-label={t('admin.image.choose')}
            className="sr-only"
            tabIndex={-1}
            disabled={demo}
            onChange={(event) => {
              const file = event.target.files?.[0];
              // Se vacía para poder elegir el mismo archivo otra vez si falló.
              event.target.value = '';
              if (file) upload.mutate(file);
            }}
          />
          <Button
            variant="secondary"
            disabled={demo || upload.isPending}
            onClick={() => input.current?.click()}
          >
            <Upload aria-hidden className="size-5" />
            {t(upload.isPending ? 'admin.image.uploading' : 'admin.image.upload')}
          </Button>
          {value && (
            <Button variant="ghost" onClick={() => onChange('')}>
              <Trash2 aria-hidden className="size-5" />
              {t('admin.image.remove')}
            </Button>
          )}
        </div>
      </div>
      {demo && <p className="text-sm text-stone-600">{t('admin.image.demo')}</p>}
      <AdminError error={upload.error} />
      <TextField
        label={label}
        hint={hint}
        error={error}
        value={value}
        readOnly={demo}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
