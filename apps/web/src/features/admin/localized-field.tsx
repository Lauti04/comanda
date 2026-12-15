import { LOCALES } from '@comanda/shared';
import type { FieldValues, Path, UseFormRegister } from 'react-hook-form';
import { TextField } from '../../components/ui/form';
import { cn } from '../../lib/cn';

/** Un texto de la carta en cada idioma. Alcanza con completar uno. */
export function LocalizedField<T extends FieldValues>({
  name,
  label,
  error,
  register,
  className,
}: {
  name: string;
  label: string;
  error?: string;
  register: UseFormRegister<T>;
  className?: string;
}) {
  return (
    <div className={cn('grid gap-3 sm:grid-cols-2', className)}>
      {LOCALES.map((locale, index) => (
        <TextField
          key={locale}
          lang={locale}
          label={`${label} (${locale.toUpperCase()})`}
          error={index === 0 ? error : undefined}
          {...register(`${name}.${locale}` as Path<T>)}
        />
      ))}
    </div>
  );
}
