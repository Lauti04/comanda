import { parsePrice, priceToInput } from '@comanda/shared';
import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
} from 'react';
import { cn } from '../../lib/cn';

const CONTROL =
  'min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base aria-invalid:border-red-600';

/** Etiqueta, campo, ayuda y error, conectados para los lectores de pantalla. */
function FieldShell({
  id,
  label,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {(error ?? hint) && (
        <p
          id={`${id}-help`}
          className={cn('mt-1 text-sm', error ? 'text-red-700' : 'text-stone-600')}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

interface FieldProps {
  label: ReactNode;
  hint?: string;
  error?: string;
  className?: string;
}

const describe = (id: string, { hint, error }: FieldProps) => ({
  id,
  'aria-invalid': Boolean(error),
  'aria-describedby': (error ?? hint) ? `${id}-help` : undefined,
});

export function TextField({
  label,
  hint,
  error,
  className,
  ...props
}: FieldProps & InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const id = useId();
  const field = { label, hint, error, className };
  return (
    <FieldShell id={id} {...field}>
      <input {...describe(id, field)} {...props} className={CONTROL} />
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  className,
  children,
  ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) {
  const id = useId();
  const field = { label, hint, error, className };
  return (
    <FieldShell id={id} {...field}>
      <select {...describe(id, field)} {...props} className={CONTROL}>
        {children}
      </select>
    </FieldShell>
  );
}

/**
 * Precio: se escribe "8,50" o "8.50" y el formulario recibe céntimos.
 * Un texto que no es un precio se manda como NaN, que la validación rechaza.
 */
export function PriceField({
  value,
  onChange,
  ...field
}: FieldProps & { value: number | undefined; onChange: (cents: number) => void }) {
  const id = useId();
  const [text, setText] = useState(() => (value === undefined ? '' : priceToInput(value)));
  return (
    <FieldShell id={id} {...field}>
      <input
        {...describe(id, field)}
        inputMode="decimal"
        autoComplete="off"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parsePrice(e.target.value) ?? Number.NaN);
        }}
        className={cn(CONTROL, 'tabular-nums')}
      />
    </FieldShell>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: {
  label: ReactNode;
  className?: string;
} & InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return (
    <label className={cn('flex min-h-11 cursor-pointer items-center gap-3 font-medium', className)}>
      <input type="checkbox" {...props} className="size-5 shrink-0 accent-brand" />
      {label}
    </label>
  );
}

/** Interruptor para cambios que se guardan al instante, como "disponible". */
export function Switch({
  checked,
  label,
  disabled,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="grid min-h-11 w-14 shrink-0 place-items-center disabled:opacity-50"
    >
      <span
        className={cn(
          'flex h-7 w-12 items-center rounded-full p-1 transition-colors',
          checked ? 'bg-emerald-600' : 'bg-stone-400',
        )}
      >
        <span
          className={cn(
            'size-5 rounded-full bg-white shadow transition-transform',
            checked && 'translate-x-5',
          )}
        />
      </span>
    </button>
  );
}
