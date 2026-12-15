import { useId } from 'react';
import { Button } from './button';
import { Sheet } from './sheet';

/** Confirmación para acciones que no se pueden deshacer. */
export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const titleId = useId();
  return (
    <Sheet open={open} onClose={onClose} labelledBy={titleId}>
      <div className="space-y-4 p-6 text-stone-900">
        <h2 id={titleId} className="text-2xl font-black text-balance">
          {title}
        </h2>
        <p className="text-stone-600">{text}</p>
        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Button
            size="lg"
            className="flex-1"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
          <Button size="lg" variant="secondary" className="flex-1" onClick={onClose}>
            {cancelLabel}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
