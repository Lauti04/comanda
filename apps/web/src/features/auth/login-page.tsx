import { loginSchema, USER_ROLES, type LoginInput } from '@comanda/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { TriangleAlert } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';
import { useAppSettings } from '../../app/use-app-settings';
import { LanguageSwitcher } from '../../components/language-switcher';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/form';
import { FullPageLoader } from '../../components/ui/full-page-state';
import { VenueBrand } from '../../components/venue-brand';
import { ApiError } from '../../lib/api';
import { homeForRole, useDemoLogin, useLogin, useSession } from './session';

export function LoginPage() {
  const { t } = useTranslation();
  const settings = useAppSettings();
  const session = useSession();
  const login = useLogin();
  const location = useLocation();
  const { register, handleSubmit, formState } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (session.isPending) return <FullPageLoader />;
  if (session.data) {
    // Viene del estado de navegación interno, no de la URL: nadie puede armar un enlace
    // que después del login mande a otro sitio.
    const from = (location.state as { from?: string } | null)?.from;
    const { role } = session.data;
    // Quien entra como cocina después de intentar abrir el panel va a la cocina, no a un error.
    const allowed = from && !(role === 'kitchen' && from.startsWith('/admin'));
    return <Navigate to={allowed ? from : homeForRole(role)} replace />;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-3 p-4">
        <VenueBrand settings={settings} />
        <LanguageSwitcher />
      </header>
      <main className="grid flex-1 place-items-center px-4 pb-16">
        <div className="w-full max-w-sm space-y-4">
          {settings.demo && <DemoAccess />}
          <form
            noValidate
            onSubmit={handleSubmit((values) => login.mutate(values))}
            className="space-y-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200 sm:p-8"
          >
            <div>
              <h1 className="text-2xl font-black tracking-tight">{t('auth.title')}</h1>
              <p className="mt-1 text-stone-600">{t('auth.subtitle')}</p>
            </div>
            <TextField
              label={t('auth.email')}
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              error={formState.errors.email && t('auth.emailInvalid')}
              {...register('email')}
            />
            <TextField
              label={t('auth.password')}
              type="password"
              autoComplete="current-password"
              error={formState.errors.password && t('auth.passwordRequired')}
              {...register('password')}
            />
            {login.error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800"
              >
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                {t(loginErrorKey(login.error))}
              </p>
            )}
            <Button type="submit" size="lg" block disabled={login.isPending}>
              {login.isPending ? t('auth.submitting') : t('auth.submit')}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}

/** En la demo pública cualquiera puede entrar a mirar la cocina o el panel. */
function DemoAccess() {
  const { t } = useTranslation();
  const login = useDemoLogin();
  return (
    <section
      aria-label={t('auth.demoTitle')}
      className="space-y-3 rounded-3xl bg-brand-soft p-6 ring-1 ring-brand-muted sm:p-8"
    >
      <h2 className="text-xl font-black">{t('auth.demoTitle')}</h2>
      <p className="text-stone-700">{t('auth.demoText')}</p>
      <div className="grid grid-cols-2 gap-3">
        {USER_ROLES.map((role) => (
          <Button key={role} disabled={login.isPending} onClick={() => login.mutate(role)}>
            {t(`auth.demoRoles.${role}`)}
          </Button>
        ))}
      </div>
      {login.error && (
        <p role="alert" className="text-sm font-medium text-red-800">
          {t(loginErrorKey(login.error))}
        </p>
      )}
    </section>
  );
}

function loginErrorKey(error: Error) {
  const code = error instanceof ApiError ? error.code : '';
  if (code === 'INVALID_CREDENTIALS') return 'auth.invalidCredentials';
  if (code === 'TOO_MANY_REQUESTS') return 'auth.tooManyAttempts';
  if (code === 'NETWORK_ERROR') return 'errors.network';
  return 'errors.generic';
}
