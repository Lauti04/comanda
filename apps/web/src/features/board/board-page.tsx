import { formatOrderNumber } from '@comanda/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSettings } from '../../app/use-app-settings';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { VenueBrand } from '../../components/venue-brand';
import { cn } from '../../lib/cn';
import { queryKeys, useBoard } from '../../lib/queries';
import { useChime } from '../../lib/use-chime';
import { usePublicOrderEvents } from '../../lib/use-order-events';
import { useWakeLock } from '../../lib/use-wake-lock';

const HIGHLIGHT_MS = 10_000;

/**
 * Pantalla de retiro para una TV: números en preparación y listos, sin nada más del pedido.
 * Cuando un número pasa a "listo" suena un aviso y queda resaltado unos segundos.
 */
export function BoardPage() {
  const { t } = useTranslation();
  const settings = useAppSettings();
  const queryClient = useQueryClient();
  const board = useBoard();
  const chime = useChime('board');
  const [justReady, setJustReady] = useState<number | null>(null);
  useWakeLock();

  useEffect(() => {
    if (justReady === null) return;
    const timer = setTimeout(() => setJustReady(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [justReady]);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: queryKeys.board });
  usePublicOrderEvents((event) => {
    if (event.status === 'ready') {
      setJustReady(event.number);
      chime.play();
    }
    refresh();
  }, refresh);

  if (board.isPending) return <FullPageLoader />;
  if (!board.data) {
    return <FullPageError error={board.error} onRetry={() => void board.refetch()} />;
  }

  return (
    <div className="flex h-dvh flex-col bg-stone-900 text-white">
      <header className="flex items-center justify-between gap-4 px-[2vw] py-3">
        <h1 className="sr-only">{t('board.title')}</h1>
        <VenueBrand settings={settings} className="text-xl" />
        <button
          type="button"
          aria-label={t(chime.enabled ? 'kitchen.soundOn' : 'kitchen.soundOff')}
          aria-pressed={chime.enabled}
          onClick={chime.toggle}
          className="grid size-11 place-items-center rounded-xl bg-white/10 hover:bg-white/20"
        >
          {chime.enabled ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
        </button>
      </header>
      <main className="grid min-h-0 flex-1 gap-[1.5vw] p-[1.5vw] pt-0 landscape:grid-cols-[2fr_3fr] portrait:grid-rows-[3fr_2fr]">
        <NumberList
          title={t('board.preparing')}
          empty={t('board.emptyPreparing')}
          numbers={board.data.preparing}
          className="bg-white/5 portrait:order-2"
          numberClassName="text-[clamp(2rem,5vmax,6rem)] text-stone-300"
        />
        <NumberList
          live
          title={t('board.ready')}
          empty={t('board.emptyReady')}
          numbers={board.data.ready}
          highlighted={justReady}
          className="bg-emerald-600"
          numberClassName="text-[clamp(3rem,8vmax,10rem)]"
        />
      </main>
    </div>
  );
}

function NumberList({
  title,
  empty,
  numbers,
  highlighted,
  live,
  className,
  numberClassName,
}: {
  title: string;
  empty: string;
  numbers: number[];
  highlighted?: number | null;
  live?: boolean;
  className?: string;
  numberClassName: string;
}) {
  return (
    <section
      aria-label={title}
      className={cn('flex min-h-0 flex-col overflow-hidden rounded-3xl p-[2vmax]', className)}
    >
      <h2 className="text-[clamp(1.25rem,2.6vmax,3rem)] font-bold">{title}</h2>
      {numbers.length === 0 && (
        <p className="m-auto text-center text-[clamp(1rem,1.8vmax,2rem)] opacity-80">{empty}</p>
      )}
      <ul
        aria-live={live ? 'polite' : undefined}
        className="mt-[1vmax] flex min-h-0 flex-wrap content-start gap-x-[2.5vmax] gap-y-[0.5vmax]"
      >
        {numbers.map((number) => (
          <li
            key={number}
            className={cn(
              'rounded-2xl px-[0.15em] leading-tight font-black tabular-nums',
              numberClassName,
              number === highlighted && 'animate-pulse bg-white text-emerald-700',
            )}
          >
            {formatOrderNumber(number)}
          </li>
        ))}
      </ul>
    </section>
  );
}
