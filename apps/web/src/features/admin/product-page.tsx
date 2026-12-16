import {
  ALLERGENS,
  LIMITS,
  localize,
  PRODUCT_TAGS,
  productInputSchema,
  type AdminMenuResponse,
  type MenuProduct,
  type ProductInput,
} from '@comanda/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import {
  Controller,
  useFieldArray,
  useForm,
  type Control,
  type FieldErrors,
  type Resolver,
  type UseFormRegister,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import type { z } from 'zod';
import { Button, ButtonLink } from '../../components/ui/button';
import { Checkbox, PriceField, SelectField, TextField } from '../../components/ui/form';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { useLocale } from '../../i18n';
import { useAdminMenu, useMenuMutation } from './admin-api';
import { AdminError } from './admin-error';
import { ImageField } from './image-field';
import { LocalizedField } from './localized-field';

type ProductForm = z.input<typeof productInputSchema>;

const schemaResolver = zodResolver(productInputSchema);

/** Los campos opcionales vacíos llegan como '' y la validación los espera sin definir. */
const resolver: Resolver<ProductForm, unknown, ProductInput> = (values, context, options) => {
  const { description, imageUrl } = values;
  return schemaResolver(
    {
      ...values,
      description: description?.es?.trim() || description?.en?.trim() ? description : undefined,
      imageUrl: imageUrl?.trim() || undefined,
    },
    context,
    options,
  );
};

const text = (value?: { es?: string; en?: string }) => ({
  es: value?.es ?? '',
  en: value?.en ?? '',
});

function toForm(product: MenuProduct | undefined, categoryId: string): ProductForm {
  return {
    categoryId: product?.categoryId ?? categoryId,
    name: text(product?.name),
    description: text(product?.description),
    priceCents: product?.priceCents ?? Number.NaN,
    imageUrl: product?.imageUrl ?? '',
    allergens: product?.allergens ?? [],
    tags: product?.tags ?? [],
    available: product?.available ?? true,
    optionGroups: (product?.optionGroups ?? []).map((group) => ({
      ...group,
      name: text(group.name),
      options: group.options.map((option) => ({ ...option, name: text(option.name) })),
    })),
  };
}

const emptyOption = () => ({ name: text(), priceDeltaCents: 0, available: true });
const emptyGroup = () => ({
  name: text(),
  minSelect: 0,
  maxSelect: 1,
  options: [emptyOption()],
});

/** Alta y edición de un producto, con sus grupos de opciones. */
export function ProductPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const menu = useAdminMenu();

  if (menu.isPending) return <FullPageLoader />;
  if (!menu.data) return <FullPageError error={menu.error} onRetry={() => void menu.refetch()} />;

  const { categories } = menu.data;
  const product = categories.flatMap((c) => c.products).find((p) => p.id === id);
  if (id !== 'new' && !product) {
    return (
      <div className="space-y-4">
        <p>{t('admin.product.notFound')}</p>
        <ButtonLink to="/admin/menu">{t('admin.product.back')}</ButtonLink>
      </div>
    );
  }

  const categoryId = params.get('category') ?? categories[0]?.id ?? '';
  return <ProductEditor key={id} {...{ product, categoryId, categories }} />;
}

function ProductEditor({
  product,
  categoryId,
  categories,
}: {
  product?: MenuProduct;
  categoryId: string;
  categories: AdminMenuResponse['categories'];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const navigate = useNavigate();
  const mutation = useMenuMutation();
  const { register, control, handleSubmit, formState } = useForm<
    ProductForm,
    unknown,
    ProductInput
  >({ resolver, defaultValues: toForm(product, categoryId) });
  const { errors } = formState;
  // keyName: por defecto useFieldArray usa "id" y pisaría el id real del grupo.
  const groups = useFieldArray({ control, name: 'optionGroups', keyName: 'key' });
  const invalid = t('admin.invalid');

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={handleSubmit((values) =>
        mutation.mutate(
          {
            method: product ? 'PUT' : 'POST',
            path: product ? `/products/${product.id}` : '/products',
            body: values,
          },
          { onSuccess: () => navigate('/admin/menu') },
        ),
      )}
    >
      <div>
        <Link
          to="/admin/menu"
          className="inline-flex min-h-11 items-center gap-2 font-medium text-stone-600 hover:underline"
        >
          <ArrowLeft aria-hidden className="size-5" />
          {t('admin.product.back')}
        </Link>
        <h1 className="text-3xl font-black tracking-tight">
          {t(product ? 'admin.product.edit' : 'admin.product.new')}
        </h1>
      </div>

      <Card title={t('admin.product.basics')}>
        <LocalizedField
          name="name"
          label={t('admin.menu.name')}
          error={errors.name && invalid}
          register={register}
        />
        <LocalizedField
          name="description"
          label={t('admin.product.description')}
          error={errors.description && invalid}
          register={register}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Controller
            control={control}
            name="priceCents"
            render={({ field }) => (
              <PriceField
                label={t('admin.product.price')}
                error={errors.priceCents && invalid}
                value={Number.isNaN(field.value) ? undefined : field.value}
                onChange={field.onChange}
              />
            )}
          />
          <SelectField
            label={t('admin.product.category')}
            error={errors.categoryId && invalid}
            {...register('categoryId')}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {localize(category.name, locale)}
              </option>
            ))}
          </SelectField>
        </div>
        <Controller
          control={control}
          name="imageUrl"
          render={({ field }) => (
            <ImageField
              label={`${t('admin.product.image')} · ${t('admin.optional')}`}
              hint={t('admin.product.imageHint')}
              error={errors.imageUrl && invalid}
              value={field.value ?? ''}
              onChange={field.onChange}
            />
          )}
        />
        <Checkbox label={t('admin.product.available')} {...register('available')} />
      </Card>

      <Card title={t('admin.product.options')} hint={t('admin.product.optionsHint')}>
        {groups.fields.map((group, index) => (
          <OptionGroupEditor
            key={group.key}
            index={index}
            control={control}
            register={register}
            errors={errors}
            onRemove={() => groups.remove(index)}
          />
        ))}
        {groups.fields.length < LIMITS.maxOptionGroupsPerProduct && (
          <Button variant="secondary" onClick={() => groups.append(emptyGroup())}>
            <Plus aria-hidden className="size-5" />
            {t('admin.product.addGroup')}
          </Button>
        )}
      </Card>

      <Card title={t('admin.product.tags')}>
        <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-4">
          {PRODUCT_TAGS.map((tag) => (
            <Checkbox key={tag} value={tag} label={t(`tags.${tag}`)} {...register('tags')} />
          ))}
        </div>
      </Card>

      <Card title={t('admin.product.allergens')}>
        <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 md:grid-cols-4">
          {ALLERGENS.map((allergen) => (
            <Checkbox
              key={allergen}
              value={allergen}
              label={t(`allergens.${allergen}`)}
              {...register('allergens')}
            />
          ))}
        </div>
      </Card>

      <div className="sticky bottom-0 -mx-4 space-y-3 border-t border-stone-200 bg-stone-50/95 p-4 backdrop-blur sm:mx-0 sm:px-0">
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="font-medium text-red-700">
            {t('admin.formInvalid')}
          </p>
        )}
        <AdminError error={mutation.error} />
        <div className="flex justify-end gap-3">
          <ButtonLink to="/admin/menu" variant="secondary">
            {t('admin.cancel')}
          </ButtonLink>
          <Button type="submit" disabled={mutation.isPending}>
            {t(mutation.isPending ? 'admin.saving' : 'admin.save')}
          </Button>
        </div>
      </div>
    </form>
  );
}

function OptionGroupEditor({
  index,
  control,
  register,
  errors,
  onRemove,
}: {
  index: number;
  control: Control<ProductForm, unknown, ProductInput>;
  register: UseFormRegister<ProductForm>;
  errors: FieldErrors<ProductForm>;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const name = `optionGroups.${index}` as const;
  const options = useFieldArray({ control, name: `${name}.options`, keyName: 'key' });
  const groupErrors = errors.optionGroups?.[index];
  const invalid = t('admin.invalid');

  return (
    <fieldset className="space-y-4 rounded-2xl border border-stone-300 p-4">
      <legend className="px-2 font-bold">{t('admin.product.group', { number: index + 1 })}</legend>
      <LocalizedField
        name={`${name}.name`}
        label={t('admin.menu.name')}
        error={groupErrors?.name && invalid}
        register={register}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          type="number"
          min={0}
          label={t('admin.product.min')}
          error={groupErrors?.minSelect && invalid}
          {...register(`${name}.minSelect`, { valueAsNumber: true })}
        />
        <TextField
          type="number"
          min={1}
          label={t('admin.product.max')}
          error={groupErrors?.maxSelect && invalid}
          {...register(`${name}.maxSelect`, { valueAsNumber: true })}
        />
      </div>
      {(groupErrors?.minSelect ?? groupErrors?.maxSelect) && (
        <p className="text-sm text-red-700">{t('admin.product.groupError')}</p>
      )}

      <ul className="space-y-3">
        {options.fields.map((option, optionIndex) => {
          const optionName = `${name}.options.${optionIndex}` as const;
          const optionErrors = groupErrors?.options?.[optionIndex];
          return (
            <li key={option.key} className="space-y-2 rounded-xl bg-stone-50 p-3">
              <LocalizedField
                name={`${optionName}.name`}
                label={t('admin.product.option', { number: optionIndex + 1 })}
                error={optionErrors?.name && invalid}
                register={register}
              />
              <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
                <Controller
                  control={control}
                  name={`${optionName}.priceDeltaCents`}
                  render={({ field }) => (
                    <PriceField
                      className="w-28"
                      label={t('admin.product.extraPrice')}
                      error={optionErrors?.priceDeltaCents && invalid}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                <Checkbox
                  label={t('admin.product.optionAvailable')}
                  {...register(`${optionName}.available`)}
                />
                <Button
                  variant="ghost"
                  className="ml-auto"
                  disabled={options.fields.length === 1}
                  aria-label={t('admin.product.removeOption', { number: optionIndex + 1 })}
                  onClick={() => options.remove(optionIndex)}
                >
                  <Trash2 aria-hidden className="size-5" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap justify-between gap-2">
        <Button
          variant="secondary"
          disabled={options.fields.length >= LIMITS.maxOptionsPerGroup}
          onClick={() => options.append(emptyOption())}
        >
          <Plus aria-hidden className="size-5" />
          {t('admin.product.addOption')}
        </Button>
        <Button variant="ghost" className="text-red-700" onClick={onRemove}>
          <Trash2 aria-hidden className="size-5" />
          {t('admin.product.removeGroup', { number: index + 1 })}
        </Button>
      </div>
    </fieldset>
  );
}

function Card({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        {hint && <p className="text-stone-600">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
