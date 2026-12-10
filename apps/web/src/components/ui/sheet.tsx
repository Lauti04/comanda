import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

/**
 * Hoja modal sobre el <dialog> nativo del navegador: trae gratis el foco atrapado,
 * cerrar con Escape y el fondo oscuro. En el celular aparece desde abajo (bottom sheet)
 * y en pantallas grandes como un diálogo centrado.
 */
export function Sheet({
  open,
  onClose,
  labelledBy,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Evita que la página de atrás se desplace mientras la hoja está abierta.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      // Un clic en el fondo oscuro (fuera del contenido) cierra la hoja.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        'fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-white p-0 text-stone-900 shadow-2xl',
        'backdrop:bg-stone-950/50 backdrop:backdrop-blur-[2px]',
        'md:inset-0 md:m-auto md:h-fit md:max-h-[88dvh] md:max-w-lg md:rounded-3xl',
        className,
      )}
    >
      {open && children}
    </dialog>
  );
}
