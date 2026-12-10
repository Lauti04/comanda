/** Une clases condicionales: cn('a', isOn && 'b') → 'a b'. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
