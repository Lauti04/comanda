import { LOCALES, SERVICE_TYPES, settingsInputSchema, type SettingsInput } from '@comanda/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck } from 'lucide-react';
import { Controller, useForm, useWatch, type Resolver } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { contrastText } from '../../app/theme';
import { useAppSettings } from '../../app/use-app-settings';
import { Button } from '../../components/ui/button';
import { Checkbox, SelectField, TextField } from '../../components/ui/form';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { useAdminSettings, useSettingsMutation } from './admin-api';
import { AdminError } from './admin-error';
import { ImageField } from './image-field';

const schemaResolver = zodResolver(settingsInputSchema);

/** Los enlaces opcionales vacíos llegan como '' y la validación los espera sin definir. */
const resolver: Resolver<SettingsInput> = (values, context, options) =>
  schemaResolver(
    {
      ...values,
      logoUrl: values.logoUrl?.trim() || undefined,
      reviewUrl: values.reviewUrl?.trim() || undefined,
    },
    context,
    options,
  );

const TIME_ZONES = Intl.supportedValuesOf('timeZone');
const LOCALE_NAMES = { es: 'Español', en: 'English' } as const;

export function SettingsPage() {
  const settings = useAdminSettings();
  if (settings.isPending) return <FullPageLoader />;
  if (!settings.data) {
    return <FullPageError error={settings.error} onRetry={() => void settings.refetch()} />;
  }
  return <SettingsForm settings={settings.data} />;
}

function SettingsForm({ settings }: { settings: SettingsInput }) {
  const { t } = useTranslation();
  const demo = Boolean(useAppSettings().demo);
  const mutation = useSettingsMutation();
  const { register, control, handleSubmit, formState, reset } = useForm<SettingsInput>({
    resolver,
    defaultValues: {
      ...settings,
      logoUrl: settings.logoUrl ?? '',
      reviewUrl: settings.reviewUrl ?? '',
    },
  });
  const { errors, isDirty } = formState;
  const color = useWatch({ control, name: 'primaryColor' });
  const validColor = /^#[0-9a-f]{6}$/i.test(color);
  const invalid = t('admin.invalid');

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={handleSubmit((values) =>
        mutation.mutate(
          { method: 'PUT', path: '/settings', body: values },
          {
            onSuccess: () =>
              reset({
                ...values,
                logoUrl: values.logoUrl ?? '',
                reviewUrl: values.reviewUrl ?? '',
              }),
          },
        ),
      )}
    >
      <h1 className="text-3xl font-black tracking-tight">{t('admin.nav.settings')}</h1>

      <Section title={t('admin.settings.service')}>
        <div>
          <Checkbox label={t('admin.settings.accepting')} {...register('acceptingOrders')} />
          <p className="text-sm text-stone-600">{t('admin.settings.acceptingHint')}</p>
        </div>
        <fieldset>
          <legend className="text-sm font-semibold">{t('admin.settings.serviceTypes')}</legend>
          <div className="flex flex-wrap gap-x-6">
            {SERVICE_TYPES.map((type) => (
              <Checkbox
                key={type}
                value={type}
                label={t(`kiosk.${type}`)}
                {...register('serviceTypes')}
              />
            ))}
          </div>
          {errors.serviceTypes && <p className="text-sm text-red-700">{invalid}</p>}
        </fieldset>
        <TextField
          type="url"
          label={`${t('admin.settings.review')} · ${t('admin.optional')}`}
          hint={t('admin.settings.reviewHint')}
          error={errors.reviewUrl && invalid}
          readOnly={demo}
          {...register('reviewUrl')}
        />
      </Section>

      <Section title={t('admin.settings.brand')}>
        <TextField
          label={t('admin.settings.venueName')}
          error={errors.venueName && invalid}
          {...register('venueName')}
        />
        <Controller
          control={control}
          name="logoUrl"
          render={({ field }) => (
            <ImageField
              label={`${t('admin.settings.logo')} · ${t('admin.optional')}`}
              error={errors.logoUrl && invalid}
              value={field.value ?? ''}
              onChange={field.onChange}
            />
          )}
        />
        <div className="flex flex-wrap items-end gap-4">
          <TextField
            type="color"
            className="w-28"
            label={t('admin.settings.color')}
            error={errors.primaryColor && invalid}
            {...register('primaryColor')}
          />
          {validColor && (
            <span
              className="grid min-h-12 place-items-center rounded-xl px-5 font-semibold"
              style={{ backgroundColor: color, color: contrastText(color) }}
            >
              {t('admin.settings.preview')}
            </span>
          )}
        </div>
      </Section>

      <Section title={t('admin.settings.regional')}>
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField label={t('admin.settings.defaultLocale')} {...register('defaultLocale')}>
            {LOCALES.map((locale) => (
              <option key={locale} value={locale}>
                {LOCALE_NAMES[locale]}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('admin.settings.currency')}
            maxLength={3}
            error={errors.currency && invalid}
            {...register('currency', { setValueAs: (v: string) => v.trim().toUpperCase() })}
          />
          <SelectField
            label={t('admin.settings.timezone')}
            error={errors.timezone && invalid}
            {...register('timezone')}
          >
            {(TIME_ZONES.includes(settings.timezone)
              ? TIME_ZONES
              : [settings.timezone, ...TIME_ZONES]
            ).map((zone) => (
              <option key={zone}>{zone}</option>
            ))}
          </SelectField>
        </div>
      </Section>

      <Section title={t('admin.settings.devices')}>
        <div className="grid items-end gap-4 sm:grid-cols-3">
          <TextField
            type="number"
            label={t('admin.settings.idle')}
            error={errors.kiosk?.idleSeconds && invalid}
            {...register('kiosk.idleSeconds', { valueAsNumber: true })}
          />
          <TextField
            type="number"
            label={t('admin.settings.warning')}
            error={errors.kiosk?.warningSeconds && invalid}
            {...register('kiosk.warningSeconds', { valueAsNumber: true })}
          />
          <TextField
            type="number"
            label={t('admin.settings.late')}
            error={errors.kitchen?.lateAfterMinutes && invalid}
            {...register('kitchen.lateAfterMinutes', { valueAsNumber: true })}
          />
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-end gap-4 border-t border-stone-200 bg-stone-50/95 p-4 backdrop-blur sm:mx-0 sm:px-0">
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="mr-auto font-medium text-red-700">
            {t('admin.formInvalid')}
          </p>
        )}
        <AdminError error={mutation.error} />
        {mutation.isSuccess && !isDirty && (
          <p role="status" className="flex items-center gap-2 font-medium text-emerald-800">
            <CircleCheck aria-hidden className="size-5" />
            {t('admin.saved')}
          </p>
        )}
        <Button type="submit" disabled={mutation.isPending}>
          {t(mutation.isPending ? 'admin.saving' : 'admin.save')}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
