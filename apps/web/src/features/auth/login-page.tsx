import { loginSchema, type LoginInput } from '@comanda/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { TriangleAlert } from 'lucide-react';
import { type InputHTMLAttributes, useId } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';
import { useAppSettings } from '../../app/use-app-settings';
import { LanguageSwitcher } from '../../components/language-switcher';
import { Button } from '../../components/ui/button';
import { FullPageLoader } from '../../components/ui/full-page-state';
import { VenueBrand } from '../../components/venue-brand';
import { ApiError } from '../../lib/api';
import { homeForRole, useLogin, useSession } from './session';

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
    return <Navigate to={from ?? homeForRole(session.data.role)} replace />;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-3 p-4">
        <VenueBrand settings={settings} />
        <LanguageSwitcher />
      </header>
      <main className="grid flex-1 place-items-center px-4 pb-16">
        <form
          noValidate
          onSubmit={handleSubmit((values) => login.mutate(values))}
          className="w-full max-w-sm space-y-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200 sm:p-8"
        >
          <div>
            <h1 className="text-2xl font-black tracking-tight">{t('auth.title')}</h1>
            <p className="mt-1 text-stone-600">{t('auth.subtitle')}</p>
          </div>
          <Field
            label={t('auth.email')}
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            error={formState.errors.email && t('auth.emailInvalid')}
            {...register('email')}
          />
          <Field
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
      </main>
    </div>
  );
}

function loginErrorKey(error: Error) {
  const code = error instanceof ApiError ? error.code : '';
  if (code === 'INVALID_CREDENTIALS') return 'auth.invalidCredentials';
  if (code === 'TOO_MANY_REQUESTS') return 'auth.tooManyAttempts';
  if (code === 'NETWORK_ERROR') return 'errors.network';
  return 'errors.generic';
}

function Field({
  label,
  error,
  ...props
}: { label: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base aria-invalid:border-red-600"
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
