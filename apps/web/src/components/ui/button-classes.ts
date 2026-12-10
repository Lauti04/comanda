import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'md' | 'lg' | 'xl';

export interface StyleProps {
  variant?: Variant;
  size?: Size;
  block?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-brand-contrast hover:bg-brand-strong shadow-sm',
  secondary: 'bg-white text-stone-900 ring-1 ring-stone-300 hover:bg-stone-100',
  ghost: 'text-stone-700 hover:bg-stone-200/60',
};

// Alturas mínimas pensadas para dedos: 44 px (celular), 56 px y 72 px (tótem).
const SIZES: Record<Size, string> = {
  md: 'min-h-11 px-4 text-sm gap-2 rounded-xl',
  lg: 'min-h-14 px-6 text-base gap-2.5 rounded-2xl',
  xl: 'min-h-18 px-8 text-xl gap-3 rounded-3xl',
};

export function buttonClasses({ variant = 'primary', size = 'md', block }: StyleProps = {}) {
  return cn(
    'inline-flex items-center justify-center font-semibold transition-colors select-none',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    block && 'w-full',
  );
}
