import {
  ChefHat,
  Info,
  LogOut,
  QrCode,
  ReceiptText,
  Settings,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet } from 'react-router';
import { useAppSettings } from '../../app/use-app-settings';
import { LanguageSwitcher } from '../../components/language-switcher';
import { VenueBrand } from '../../components/venue-brand';
import { cn } from '../../lib/cn';
import { useLogout } from '../auth/session';

const SECTIONS = [
  { to: '/admin', key: 'orders', icon: ReceiptText, end: true },
  { to: '/admin/menu', key: 'menu', icon: UtensilsCrossed, end: false },
  { to: '/admin/tables', key: 'tables', icon: QrCode, end: false },
  { to: '/admin/staff', key: 'staff', icon: Users, end: false },
  { to: '/admin/settings', key: 'settings', icon: Settings, end: false },
] as const;

const ACTION =
  'flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium text-stone-700 hover:bg-stone-200/60';

/** Marco del panel: barra lateral en PC y pestañas arriba en celular y tablet. */
export function AdminLayout() {
  const { t } = useTranslation();
  const settings = useAppSettings();
  const logout = useLogout();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] print:block">
      <header className="border-b border-stone-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0 print:hidden">
        <div className="flex items-center justify-between gap-3 p-4">
          <VenueBrand settings={settings} />
          <div className="flex shrink-0 gap-1 lg:hidden">
            <Link
              to="/kitchen"
              aria-label={t('admin.nav.kitchen')}
              className={cn(ACTION, 'w-11 justify-center')}
            >
              <ChefHat aria-hidden className="size-5 shrink-0" />
            </Link>
            <button
              type="button"
              aria-label={t('auth.logout')}
              onClick={() => logout.mutate()}
              className={cn(ACTION, 'w-11 justify-center')}
            >
              <LogOut aria-hidden className="size-5 shrink-0" />
            </button>
          </div>
        </div>
        <nav aria-label={t('admin.title')} className="px-2 pb-2 lg:flex-1 lg:px-3">
          <ul className="grid grid-cols-5 gap-1 lg:grid-cols-1">
            {SECTIONS.map(({ to, key, icon: Icon, end }) => (
              <li key={key}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-semibold sm:flex-row sm:gap-2 sm:text-base lg:justify-start lg:px-3',
                      isActive
                        ? 'bg-brand-soft text-brand-ink'
                        : 'text-stone-700 hover:bg-stone-100',
                    )
                  }
                >
                  <Icon aria-hidden className="size-5 shrink-0" />
                  {t(`admin.nav.${key}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden space-y-1 p-3 lg:block">
          <Link to="/kitchen" className={ACTION}>
            <ChefHat aria-hidden className="size-5" />
            {t('admin.nav.kitchen')}
          </Link>
          <button
            type="button"
            onClick={() => logout.mutate()}
            className={cn(ACTION, 'w-full text-left')}
          >
            <LogOut aria-hidden className="size-5" />
            {t('auth.logout')}
          </button>
          <LanguageSwitcher className="mt-2" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl p-4 pb-24 sm:p-6 lg:p-8 print:max-w-none print:p-0">
        {settings.demo && (
          <p className="mb-6 flex items-start gap-2 rounded-2xl bg-amber-50 p-4 text-amber-950 ring-1 ring-amber-200 print:hidden">
            <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
            {t('admin.demoNotice', { minutes: settings.demo.resetMinutes })}
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
}
