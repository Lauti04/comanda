import { twMerge } from 'tailwind-merge';

/**
 * Une clases condicionales. Si dos clases de Tailwind chocan (por ejemplo justify-center y
 * justify-between), gana la última: así un componente puede ajustar los estilos de otro.
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return twMerge(classes);
}
