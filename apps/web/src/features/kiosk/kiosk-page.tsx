import type { ServiceType } from '@comanda/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Hand, RotateCcw, ShoppingBag, Store, Utensils } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSettings } from '../../app/use-app-settings';
import { LanguageSwitcher } from '../../components/language-switcher';
import { Button } from '../../components/ui/button';
import { Sheet } from '../../components/ui/sheet';
import { VenueBrand } from '../../components/venue-brand';
import { setLocale, useLocale } from '../../i18n';
import { queryKeys, useMenu } from '../../lib/queries';
import { useWakeLock } from '../../lib/use-wake-lock';
import { useCartStore } from '../cart/cart-store';
import { MenuScreen } from '../menu/menu-screen';
import { KioskDone } from './kiosk-done';
import { useIdleReset } from './use-idle-reset';

type Step =
  | { name: 'welcome' }
  | { name: 'service' }
  | { name: 'menu'; serviceType: ServiceType }
  | { name: 'done'; orderNumber: number };

const SERVICE_ICONS = { dine_in: Utensils, takeaway: ShoppingBag } as const;

/** Escala la interfaz para una pantalla grande (ver html.kiosk en index.css). */
function useKioskMode() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('kiosk');
    // Mantener el dedo apoyado no tiene que abrir el menú del navegador.
    const prevent = (event: Event) => event.preventDefault();
    document.addEventListener('contextmenu', prevent);
    return () => {
      root.classList.remove('kiosk');
      document.removeEventListener('contextmenu', prevent);
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, []);
}

/**
 * Tótem de autopedido: inicio → comer aquí o para llevar → carta → número de retiro.
 * Si alguien lo deja a medias, avisa y vuelve solo al inicio para el próximo cliente.
 */
export function KioskPage() {
  const { t } = useTranslation();
  const settings = useAppSettings();
  const queryClient = useQueryClient();
  const clearCart = useCartStore((s) => s.clear);
  const [step, setStep] = useState<Step>({ name: 'welcome' });
  const locale = useLocale();
  const [initialLocale] = useState(locale);
  const idleTitleId = useId();
  useKioskMode();
  useWakeLock();

  const reset = () => {
    clearCart();
    setLocale(initialLocale); // el próximo cliente no hereda el idioma del anterior
    setStep({ name: 'welcome' });
  };

  const idle = useIdleReset({
    enabled: step.name === 'service' || step.name === 'menu',
    ...settings.kiosk,
    onIdle: reset,
  });

  const start = () => {
    clearCart();
    // Los navegadores solo permiten la pantalla completa como respuesta a un toque.
    void document.documentElement.requestFullscreen?.().catch(() => {});
    // El tótem queda abierto todo el día: cada cliente empieza con la carta al día.
    void queryClient.invalidateQueries({ queryKey: queryKeys.menu });
    void queryClient.invalidateQueries({ queryKey: queryKeys.settings });
    const [only, ...rest] = settings.serviceTypes;
    setStep(only && rest.length === 0 ? { name: 'menu', serviceType: only } : { name: 'service' });
  };

  return (
    <>
      {step.name === 'welcome' && <Welcome onStart={start} />}

      {step.name === 'service' && (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-10 p-6">
          <h1 className="text-center text-4xl font-black tracking-tight text-balance">
            {t('kiosk.serviceTitle')}
          </h1>
          <div className="grid w-full max-w-2xl gap-5 sm:grid-cols-2">
            {settings.serviceTypes.map((serviceType) => {
              const Icon = SERVICE_ICONS[serviceType];
              return (
                <button
                  key={serviceType}
                  type="button"
                  onClick={() => setStep({ name: 'menu', serviceType })}
                  className="flex flex-col items-center gap-5 rounded-3xl bg-white p-10 text-2xl font-bold shadow-sm ring-2 ring-stone-200 active:bg-brand-soft active:ring-brand"
                >
                  <Icon aria-hidden className="size-20 text-brand-ink" strokeWidth={1.5} />
                  {t(`kiosk.${serviceType}`)}
                </button>
              );
            })}
          </div>
          <Button variant="ghost" size="lg" onClick={reset}>
            {t('common.back')}
          </Button>
        </main>
      )}

      {step.name === 'menu' && (
        <MenuScreen
          layout="kiosk"
          scope="kiosk"
          headerExtra={
            <Button variant="secondary" onClick={reset} aria-label={t('kiosk.restart')}>
              <RotateCcw aria-hidden className="size-4 shrink-0" />
              <span className="hidden sm:inline">{t('kiosk.restart')}</span>
            </Button>
          }
          checkout={{
            contextLabel: t(`kiosk.${step.serviceType}`),
            payNote: t('kiosk.payAtCounter'),
            toOrder: (items) => ({ channel: 'kiosk', serviceType: step.serviceType, items }),
            onPlaced: ({ order }) => setStep({ name: 'done', orderNumber: order.number }),
          }}
        />
      )}

      {step.name === 'done' && (
        <KioskDone number={step.orderNumber} reviewUrl={settings.reviewUrl} onFinish={reset} />
      )}

      <Sheet open={idle.secondsLeft !== null} onClose={idle.keepAlive} labelledBy={idleTitleId}>
        <div className="space-y-6 p-8 text-center">
          <h2 id={idleTitleId} className="text-3xl font-black">
            {t('kiosk.idleTitle')}
          </h2>
          <p className="text-lg text-stone-600 tabular-nums">
            {t('kiosk.idleText', { count: idle.secondsLeft ?? 0 })}
          </p>
          <div className="space-y-3">
            <Button size="xl" block onClick={idle.keepAlive}>
              {t('kiosk.keepGoing')}
            </Button>
            <Button size="lg" variant="ghost" block onClick={reset}>
              {t('kiosk.restart')}
            </Button>
          </div>
        </div>
      </Sheet>
    </>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  const { t } = useTranslation();
  const settings = useAppSettings();
  const menu = useMenu();
  // Una foto de cada una de las primeras categorías: sirve para cualquier local.
  const images = (menu.data?.categories ?? [])
    .map((category) => category.products.find((p) => p.available && p.imageUrl)?.imageUrl)
    .filter((url) => url !== undefined)
    .slice(0, 3);

  return (
    <div className="flex min-h-dvh flex-col bg-brand text-brand-contrast">
      <header className="flex items-center justify-between gap-3 p-5">
        <span className="min-w-0 rounded-2xl bg-white p-2 pr-4 text-stone-900">
          <VenueBrand settings={settings} className="max-w-full" />
        </span>
        <LanguageSwitcher className="shrink-0 bg-white/90" />
      </header>
      {settings.acceptingOrders ? (
        // Toda la pantalla es el botón: nadie tiene que adivinar dónde tocar.
        <button
          type="button"
          onClick={onStart}
          className="flex flex-1 flex-col items-center justify-center gap-8 p-6 text-center"
        >
          <span className="text-7xl font-black tracking-tight sm:text-8xl">
            {t('kiosk.welcome')}
          </span>
          <span className="max-w-md text-2xl text-balance">{t('kiosk.welcomeText')}</span>
          <span aria-hidden className="flex w-full max-w-2xl justify-center gap-4">
            {images.map((url) => (
              <img
                key={url}
                src={url}
                alt=""
                className="aspect-square w-1/3 rounded-3xl object-cover shadow-lg"
              />
            ))}
          </span>
          <span className="flex min-h-18 items-center gap-3 rounded-full bg-white px-10 text-2xl font-bold text-stone-900 shadow-lg motion-safe:animate-pulse">
            <Hand aria-hidden className="size-7" />
            {t('kiosk.start')}
          </span>
        </button>
      ) : (
        <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <Store aria-hidden className="size-16" />
          <h1 className="text-4xl font-black text-balance">{t('kiosk.closed')}</h1>
          <p className="text-xl">{t('kiosk.closedText')}</p>
        </main>
      )}
    </div>
  );
}
