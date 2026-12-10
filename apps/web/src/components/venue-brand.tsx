import type { PublicSettings } from '@comanda/shared';
import { cn } from '../lib/cn';

/** Logo del local, o sus iniciales sobre el color de marca si no cargó un logo. */
export function VenueBrand({
  settings,
  className,
}: {
  settings: Pick<PublicSettings, 'venueName' | 'logoUrl'>;
  className?: string;
}) {
  const initials = settings.venueName
    .split(/\s+/)
    .filter((word) => /^\p{L}/u.test(word))
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('');

  return (
    <span className={cn('inline-flex min-w-0 items-center gap-3', className)}>
      {settings.logoUrl ? (
        <img src={settings.logoUrl} alt="" className="size-10 shrink-0 rounded-xl object-cover" />
      ) : (
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-sm font-bold text-brand-contrast"
        >
          {initials}
        </span>
      )}
      <span className="truncate font-bold tracking-tight">{settings.venueName}</span>
    </span>
  );
}
