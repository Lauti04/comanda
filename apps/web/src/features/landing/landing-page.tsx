import {
  ArrowRight,
  ChefHat,
  Settings,
  Smartphone,
  Tablet,
  Tv,
  type LucideIcon,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAppSettings } from '../../app/use-app-settings';
import { LanguageSwitcher } from '../../components/language-switcher';
import { ButtonLink } from '../../components/ui/button';
import { VenueBrand } from '../../components/venue-brand';

/** Mesa de la demo que se usa en el QR y en el enlace "Carta por QR". */
export const DEMO_TABLE_PATH = '/t/demo-mesa-01';

type ScreenKey = 'qr' | 'kiosk' | 'kitchen' | 'board' | 'admin';

const SCREENS: { key: ScreenKey; to: string; icon: LucideIcon }[] = [
  { key: 'qr', to: DEMO_TABLE_PATH, icon: Smartphone },
  { key: 'kiosk', to: '/kiosk', icon: Tablet },
  { key: 'kitchen', to: '/kitchen', icon: ChefHat },
  { key: 'board', to: '/board', icon: Tv },
  { key: 'admin', to: '/admin', icon: Settings },
];

/** Portada de la demo: explica el proyecto y enlaza a cada pantalla. */
export function LandingPage() {
  const { t } = useTranslation();
  const settings = useAppSettings();
  const qrUrl = `${window.location.origin}${DEMO_TABLE_PATH}`;

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 sm:px-6">
        <VenueBrand settings={settings} />
        <LanguageSwitcher />
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-10 py-8 sm:py-14 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-sm font-semibold tracking-wide text-brand-ink uppercase">
              {t('landing.eyebrow')}
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-balance sm:text-5xl lg:text-6xl">
              {t('landing.title')}
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-pretty text-stone-600">
              {t('landing.subtitle')}
            </p>
            {/* En el celular no tiene sentido escanear un QR de la propia pantalla: botón directo. */}
            <ButtonLink to={DEMO_TABLE_PATH} size="lg" className="mt-8 md:hidden">
              {t('landing.screens.qr.title')}
              <ArrowRight aria-hidden className="size-5" />
            </ButtonLink>
          </div>

          <figure className="hidden w-64 rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-stone-200 md:block lg:w-72">
            <QRCodeSVG
              value={qrUrl}
              size={512}
              marginSize={0}
              className="h-auto w-full"
              title={t('landing.scanHint')}
            />
            <figcaption className="mt-4 text-sm text-stone-600">{t('landing.scanHint')}</figcaption>
          </figure>
        </section>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SCREENS.map(({ key, to, icon: Icon }) => (
            <li key={key}>
              <Link
                to={to}
                className="group flex h-full flex-col rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-muted"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand-ink">
                  <Icon aria-hidden className="size-6" />
                </span>
                <h2 className="mt-4 text-lg font-bold">{t(`landing.screens.${key}.title`)}</h2>
                <p className="mt-1 flex-1 text-stone-600">
                  {t(`landing.screens.${key}.description`)}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink">
                  {t('landing.open')}
                  <ArrowRight
                    aria-hidden
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>

      <footer className="border-t border-stone-200 py-6 text-center text-sm text-stone-500">
        {t('landing.footer')}
      </footer>
    </div>
  );
}
