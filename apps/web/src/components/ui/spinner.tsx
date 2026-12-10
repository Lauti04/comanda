import { cn } from '../../lib/cn';

export function Spinner({ className, label }: { className?: string; label: string }) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-3', className)}>
      <span
        aria-hidden
        className="size-6 animate-spin rounded-full border-3 border-brand-muted border-t-brand"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
