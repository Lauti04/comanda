import {
  createUserSchema,
  updateUserSchema,
  USER_ROLES,
  type CreateUserInput,
  type SessionUser,
  type UpdateUserInput,
} from '@comanda/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Trash2, UserPlus } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useAppSettings } from '../../app/use-app-settings';
import { Button } from '../../components/ui/button';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { SelectField, TextField } from '../../components/ui/form';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { Sheet } from '../../components/ui/sheet';
import { useSession } from '../auth/session';
import { useAdminUsers, useUserMutation } from './admin-api';
import { AdminError } from './admin-error';

/** Usuarios del personal: quién entra al panel y quién solo a la cocina. */
export function StaffPage() {
  const { t } = useTranslation();
  const demo = Boolean(useAppSettings().demo);
  const session = useSession();
  const users = useAdminUsers();
  const mutation = useUserMutation();
  const [editing, setEditing] = useState<SessionUser | 'new' | null>(null);
  const [deleting, setDeleting] = useState<SessionUser | null>(null);
  const titleId = useId();

  if (users.isPending) return <FullPageLoader />;
  if (!users.data)
    return <FullPageError error={users.error} onRetry={() => void users.refetch()} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">{t('admin.nav.staff')}</h1>
          <p className="text-stone-600">{t(demo ? 'admin.staff.demo' : 'admin.staff.hint')}</p>
        </div>
        <Button disabled={demo} onClick={() => setEditing('new')}>
          <UserPlus aria-hidden className="size-5" />
          {t('admin.staff.add')}
        </Button>
      </div>
      <AdminError error={mutation.error} />

      <ul className="divide-y divide-stone-100 rounded-3xl bg-white shadow-sm ring-1 ring-stone-200">
        {users.data.map((user) => {
          const isSelf = user.id === session.data?.id;
          return (
            <li key={user.id} className="flex items-center gap-2 p-3 pl-5">
              <div className="mr-auto min-w-0">
                <p className="truncate font-semibold">
                  {user.email}
                  {isSelf && (
                    <span className="font-normal text-stone-600"> · {t('admin.staff.you')}</span>
                  )}
                </p>
                <p className="text-sm text-stone-600">{t(`admin.staff.roles.${user.role}`)}</p>
              </div>
              <Button
                variant="ghost"
                className="px-3"
                disabled={demo}
                aria-label={t('admin.edit', { name: user.email })}
                onClick={() => setEditing(user)}
              >
                <Pencil aria-hidden className="size-5" />
              </Button>
              <Button
                variant="ghost"
                className="px-3"
                disabled={demo || isSelf}
                aria-label={t('admin.deleteItem', { name: user.email })}
                onClick={() => setDeleting(user)}
              >
                <Trash2 aria-hidden className="size-5" />
              </Button>
            </li>
          );
        })}
      </ul>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} labelledBy={titleId}>
        <div className="max-h-[inherit] overflow-y-auto p-6">
          <h2 id={titleId} className="text-2xl font-black">
            {t(editing === 'new' ? 'admin.staff.add' : 'admin.staff.edit')}
          </h2>
          {editing && (
            <UserForm
              user={editing === 'new' ? undefined : editing}
              isSelf={editing !== 'new' && editing.id === session.data?.id}
              onClose={() => setEditing(null)}
            />
          )}
        </div>
      </Sheet>
      <ConfirmDialog
        open={deleting !== null}
        title={t('admin.confirmDelete', { name: deleting?.email ?? '' })}
        text={t('admin.staff.deleteText')}
        confirmLabel={t('admin.delete')}
        cancelLabel={t('admin.cancel')}
        onConfirm={() =>
          deleting && mutation.mutate({ method: 'DELETE', path: `/users/${deleting.id}` })
        }
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

const createResolver = zodResolver(createUserSchema);
const updateResolver = zodResolver(updateUserSchema);

/** Al editar, la contraseña vacía significa "dejar la que tiene". */
const editResolver: Resolver<CreateUserInput> = (values, context, options) =>
  updateResolver(
    { role: values.role, password: values.password || undefined },
    context,
    options as unknown as Parameters<Resolver<UpdateUserInput>>[2],
  ) as unknown as ReturnType<Resolver<CreateUserInput>>;

function UserForm({
  user,
  isSelf,
  onClose,
}: {
  user?: SessionUser;
  isSelf: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const mutation = useUserMutation();
  const { register, handleSubmit, formState } = useForm<CreateUserInput>({
    resolver: user ? editResolver : createResolver,
    defaultValues: { email: user?.email ?? '', password: '', role: user?.role ?? 'kitchen' },
  });
  const { errors } = formState;

  return (
    <form
      noValidate
      className="mt-4 space-y-4"
      onSubmit={handleSubmit((body) =>
        mutation.mutate(
          { method: user ? 'PUT' : 'POST', path: user ? `/users/${user.id}` : '/users', body },
          { onSuccess: onClose },
        ),
      )}
    >
      <TextField
        type="email"
        autoComplete="off"
        autoCapitalize="none"
        label={t('auth.email')}
        readOnly={Boolean(user)}
        error={errors.email && t('auth.emailInvalid')}
        {...register('email')}
      />
      <TextField
        type="password"
        autoComplete="new-password"
        label={t(user ? 'admin.staff.newPassword' : 'auth.password')}
        hint={t(user ? 'admin.staff.newPasswordHint' : 'admin.staff.passwordHint')}
        error={errors.password && t('admin.staff.passwordHint')}
        {...register('password')}
      />
      {isSelf ? (
        // El propio rol no se cambia: así siempre queda alguien que puede entrar al panel.
        <input type="hidden" {...register('role')} />
      ) : (
        <SelectField label={t('admin.staff.role')} {...register('role')}>
          {USER_ROLES.map((role) => (
            <option key={role} value={role}>
              {t(`admin.staff.roles.${role}`)}
            </option>
          ))}
        </SelectField>
      )}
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
