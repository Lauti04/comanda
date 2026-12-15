import {
  categoryInputSchema,
  localize,
  type AdminMenuResponse,
  type CategoryInput,
  type MenuProduct,
} from '@comanda/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { z } from 'zod';
import { Button, ButtonLink } from '../../components/ui/button';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { Checkbox, Switch, TextField } from '../../components/ui/form';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { Sheet } from '../../components/ui/sheet';
import { useLocale } from '../../i18n';
import { cn } from '../../lib/cn';
import { useFormatPrice } from '../../lib/format';
import { useAdminMenu, useMenuMutation } from './admin-api';
import { AdminError } from './admin-error';
import { LocalizedField } from './localized-field';

type AdminCategory = AdminMenuResponse['categories'][number];

/** Devuelve los ids con el elemento movido un lugar hacia arriba (-1) o hacia abajo (1). */
function moveId(items: { id: string }[], index: number, direction: -1 | 1): string[] {
  const ids = items.map((item) => item.id);
  const [moved] = ids.splice(index, 1);
  ids.splice(index + direction, 0, moved!);
  return ids;
}

export function AdminMenuPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const menu = useAdminMenu();
  const mutation = useMenuMutation();
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);
  const [deleting, setDeleting] = useState<{ path: string; name: string } | null>(null);

  if (menu.isPending) return <FullPageLoader />;
  if (!menu.data) return <FullPageError error={menu.error} onRetry={() => void menu.refetch()} />;
  const { categories } = menu.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-black tracking-tight">{t('admin.nav.menu')}</h1>
        <Button onClick={() => setEditing('new')}>
          <Plus aria-hidden className="size-5" />
          {t('admin.menu.addCategory')}
        </Button>
      </div>
      <AdminError error={mutation.error} />
      {categories.length === 0 && <p className="text-stone-600">{t('admin.menu.emptyMenu')}</p>}

      {categories.map((category, index) => {
        const name = localize(category.name, locale);
        return (
          <section
            key={category.id}
            aria-label={name}
            className="rounded-3xl bg-white shadow-sm ring-1 ring-stone-200"
          >
            <header className="flex flex-wrap items-center gap-2 border-b border-stone-200 p-3 pl-5">
              <h2 className="mr-auto text-xl font-bold">
                {category.icon && (
                  <span aria-hidden className="mr-2">
                    {category.icon}
                  </span>
                )}
                {name}
                {!category.active && (
                  <span className="ml-2 rounded-full bg-stone-200 px-2 py-0.5 text-sm font-medium">
                    {t('admin.menu.hidden')}
                  </span>
                )}
              </h2>
              <div className="flex">
                <MoveButtons
                  name={name}
                  isFirst={index === 0}
                  isLast={index === categories.length - 1}
                  disabled={mutation.isPending}
                  onMove={(direction) =>
                    mutation.mutate({
                      method: 'PUT',
                      path: '/categories/order',
                      body: { ids: moveId(categories, index, direction) },
                    })
                  }
                />
                <IconButton label={t('admin.edit', { name })} onClick={() => setEditing(category)}>
                  <Pencil aria-hidden className="size-5" />
                </IconButton>
                <IconButton
                  label={t('admin.deleteItem', { name })}
                  onClick={() => setDeleting({ path: `/categories/${category.id}`, name })}
                >
                  <Trash2 aria-hidden className="size-5" />
                </IconButton>
              </div>
            </header>
            {category.products.length === 0 ? (
              <p className="p-5 text-stone-600">{t('admin.menu.emptyCategory')}</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {category.products.map((product, productIndex) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    isFirst={productIndex === 0}
                    isLast={productIndex === category.products.length - 1}
                    disabled={mutation.isPending}
                    onMove={(direction) =>
                      mutation.mutate({
                        method: 'PUT',
                        path: '/products/order',
                        body: { ids: moveId(category.products, productIndex, direction) },
                      })
                    }
                    onAvailability={(available) =>
                      mutation.mutate({
                        method: 'PATCH',
                        path: `/products/${product.id}/availability`,
                        body: { available },
                      })
                    }
                    onDelete={() =>
                      setDeleting({
                        path: `/products/${product.id}`,
                        name: localize(product.name, locale),
                      })
                    }
                  />
                ))}
              </ul>
            )}
            <div className="p-3">
              <ButtonLink
                variant="ghost"
                to={`/admin/menu/products/new?category=${category.id}`}
                className="text-brand-ink"
              >
                <Plus aria-hidden className="size-5" />
                {t('admin.menu.addProduct')}
              </ButtonLink>
            </div>
          </section>
        );
      })}

      <CategoryDialog category={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        title={t('admin.confirmDelete', { name: deleting?.name ?? '' })}
        text={t('admin.confirmDeleteText')}
        confirmLabel={t('admin.delete')}
        cancelLabel={t('admin.cancel')}
        onConfirm={() => deleting && mutation.mutate({ method: 'DELETE', path: deleting.path })}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function ProductRow({
  product,
  onAvailability,
  onDelete,
  ...move
}: {
  product: MenuProduct;
  isFirst: boolean;
  isLast: boolean;
  disabled: boolean;
  onMove: (direction: -1 | 1) => void;
  onAvailability: (available: boolean) => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const formatPrice = useFormatPrice();
  const name = localize(product.name, locale);

  return (
    <li className="flex flex-wrap items-center gap-x-3 px-3 py-2 sm:flex-nowrap sm:pl-5">
      <Link
        to={`/admin/menu/products/${product.id}`}
        className="flex min-w-0 flex-1 basis-60 items-center gap-3 rounded-xl py-1 hover:underline"
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=""
            className={cn('size-12 rounded-xl object-cover', !product.available && 'grayscale')}
          />
        ) : (
          <span className="size-12 rounded-xl bg-stone-100" />
        )}
        <span className="min-w-0">
          <span className="block truncate font-semibold">{name}</span>
          <span className="text-sm text-stone-600 tabular-nums">
            {formatPrice(product.priceCents)}
            {!product.available && ` · ${t('menu.soldOut')}`}
          </span>
        </span>
      </Link>
      <div className="ml-auto flex items-center">
        <Switch
          checked={product.available}
          label={t('admin.menu.availability', { name })}
          disabled={move.disabled}
          onChange={onAvailability}
        />
        <MoveButtons name={name} {...move} />
        <IconButton label={t('admin.deleteItem', { name })} onClick={onDelete}>
          <Trash2 aria-hidden className="size-5" />
        </IconButton>
      </div>
    </li>
  );
}

function MoveButtons({
  name,
  isFirst,
  isLast,
  disabled,
  onMove,
}: {
  name: string;
  isFirst: boolean;
  isLast: boolean;
  disabled: boolean;
  onMove: (direction: -1 | 1) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <IconButton
        label={t('admin.moveUp', { name })}
        disabled={disabled || isFirst}
        onClick={() => onMove(-1)}
      >
        <ArrowUp aria-hidden className="size-5" />
      </IconButton>
      <IconButton
        label={t('admin.moveDown', { name })}
        disabled={disabled || isLast}
        onClick={() => onMove(1)}
      >
        <ArrowDown aria-hidden className="size-5" />
      </IconButton>
    </>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-xl text-stone-600 hover:bg-stone-100 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function CategoryDialog({
  category,
  onClose,
}: {
  category: AdminCategory | 'new' | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <Sheet open={category !== null} onClose={onClose} labelledBy={titleId}>
      <div className="max-h-[inherit] overflow-y-auto p-6">
        <h2 id={titleId} className="text-2xl font-black">
          {t(category === 'new' ? 'admin.menu.addCategory' : 'admin.menu.editCategory')}
        </h2>
        {category && (
          <CategoryForm category={category === 'new' ? undefined : category} onClose={onClose} />
        )}
      </div>
    </Sheet>
  );
}

function CategoryForm({ category, onClose }: { category?: AdminCategory; onClose: () => void }) {
  const { t } = useTranslation();
  const mutation = useMenuMutation();
  const { register, handleSubmit, formState } = useForm<
    z.input<typeof categoryInputSchema>,
    unknown,
    CategoryInput
  >({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: {
      name: { es: category?.name.es ?? '', en: category?.name.en ?? '' },
      icon: category?.icon ?? '',
      active: category?.active ?? true,
    },
  });

  return (
    <form
      noValidate
      className="mt-4 space-y-4"
      onSubmit={handleSubmit((values) =>
        mutation.mutate(
          {
            method: category ? 'PUT' : 'POST',
            path: category ? `/categories/${category.id}` : '/categories',
            body: { ...values, icon: values.icon || undefined },
          },
          { onSuccess: onClose },
        ),
      )}
    >
      <LocalizedField
        name="name"
        label={t('admin.menu.name')}
        error={formState.errors.name && t('admin.invalid')}
        register={register}
      />
      <TextField
        label={t('admin.menu.icon')}
        error={formState.errors.icon && t('admin.invalid')}
        {...register('icon')}
      />
      <div>
        <Checkbox label={t('admin.menu.visible')} {...register('active')} />
        <p className="text-sm text-stone-600">{t('admin.menu.categoryHint')}</p>
      </div>
      <AdminError error={mutation.error} />
      <div className="flex gap-3">
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          {t('admin.cancel')}
        </Button>
        <Button type="submit" className="flex-1" disabled={mutation.isPending}>
          {t(mutation.isPending ? 'admin.saving' : 'admin.save')}
        </Button>
      </div>
    </form>
  );
}
