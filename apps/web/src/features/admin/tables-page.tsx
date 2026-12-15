import type { AdminTable } from '@comanda/shared';
import { ExternalLink, Plus, Printer, RefreshCw, Trash2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSettings } from '../../app/use-app-settings';
import { Button } from '../../components/ui/button';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { Switch, TextField } from '../../components/ui/form';
import { FullPageError, FullPageLoader } from '../../components/ui/full-page-state';
import { cn } from '../../lib/cn';
import { useAdminTables, useTableMutation } from './admin-api';
import { AdminError } from './admin-error';

/** Primer número libre, para sugerirlo al agregar una mesa. */
const nextNumber = (tables: AdminTable[]) => Math.max(0, ...tables.map((t) => t.number)) + 1;

/**
 * Mesas con su QR. La misma página sirve de hoja para imprimir: al imprimir se ocultan
 * los controles (clases print:) y quedan solo los QR de las mesas activas.
 */
export function TablesPage() {
  const { t } = useTranslation();
  const { venueName } = useAppSettings();
  const tables = useAdminTables();
  const mutation = useTableMutation();
  const [number, setNumber] = useState('');
  const [pending, setPending] = useState<{ action: 'renew' | 'delete'; table: AdminTable } | null>(
    null,
  );

  if (tables.isPending) return <FullPageLoader />;
  if (!tables.data) {
    return <FullPageError error={tables.error} onRetry={() => void tables.refetch()} />;
  }

  const tableName = (table: AdminTable) => t('menu.table', { number: table.number });
  const value = number || String(nextNumber(tables.data));

  return (
    <div className="space-y-6">
      <div className="space-y-4 print:hidden">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight">{t('admin.nav.tables')}</h1>
            <p className="text-stone-600">{t('admin.tables.hint')}</p>
          </div>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer aria-hidden className="size-5" />
            {t('admin.tables.print')}
          </Button>
        </div>
        <form
          className="flex items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate(
              { method: 'POST', path: '/tables', body: { number: Number(value) } },
              { onSuccess: () => setNumber('') },
            );
          }}
        >
          <TextField
            className="w-40"
            type="number"
            min={1}
            max={999}
            required
            label={t('admin.tables.number')}
            value={value}
            onChange={(e) => setNumber(e.target.value)}
          />
          <Button type="submit" className="min-h-12" disabled={mutation.isPending}>
            <Plus aria-hidden className="size-5" />
            {t('admin.tables.add')}
          </Button>
        </form>
        <AdminError error={mutation.error} />
        {tables.data.length === 0 && <p>{t('admin.tables.empty')}</p>}
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 print:grid-cols-3">
        {tables.data.map((table) => {
          const path = `/t/${table.code}`;
          return (
            <li
              key={table.id}
              aria-label={tableName(table)}
              className={cn(
                'break-inside-avoid rounded-3xl bg-white p-5 text-center shadow-sm ring-1 ring-stone-200 print:shadow-none',
                !table.active && 'print:hidden',
              )}
            >
              <p className="truncate text-sm font-semibold text-stone-600">{venueName}</p>
              <p className="text-2xl font-black">{tableName(table)}</p>
              <QRCodeSVG
                value={`${window.location.origin}${path}`}
                marginSize={0}
                title={t('admin.tables.scan')}
                className={cn('mx-auto my-4 h-auto w-40', !table.active && 'opacity-20')}
              />
              <p className="font-medium">
                {t(table.active ? 'admin.tables.scan' : 'admin.tables.inactive')}
              </p>
              <div className="mt-3 flex items-center justify-center border-t border-stone-200 pt-3 print:hidden">
                <Switch
                  checked={table.active}
                  label={t('admin.tables.activeLabel', { number: table.number })}
                  disabled={mutation.isPending}
                  onChange={(active) =>
                    mutation.mutate({
                      method: 'PUT',
                      path: `/tables/${table.id}`,
                      body: { number: table.number, active },
                    })
                  }
                />
                <a
                  href={path}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t('admin.tables.open', { number: table.number })}
                  className="grid size-11 place-items-center rounded-xl text-stone-600 hover:bg-stone-100"
                >
                  <ExternalLink aria-hidden className="size-5" />
                </a>
                <Button
                  variant="ghost"
                  className="px-3"
                  aria-label={t('admin.tables.renew', { number: table.number })}
                  onClick={() => setPending({ action: 'renew', table })}
                >
                  <RefreshCw aria-hidden className="size-5" />
                </Button>
                <Button
                  variant="ghost"
                  className="px-3"
                  aria-label={t('admin.deleteItem', { name: tableName(table) })}
                  onClick={() => setPending({ action: 'delete', table })}
                >
                  <Trash2 aria-hidden className="size-5" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.action === 'renew'
            ? t('admin.tables.renewTitle', { number: pending.table.number })
            : t('admin.confirmDelete', { name: pending ? tableName(pending.table) : '' })
        }
        text={t(pending?.action === 'renew' ? 'admin.tables.renewText' : 'admin.confirmDeleteText')}
        confirmLabel={t(pending?.action === 'renew' ? 'admin.tables.renewConfirm' : 'admin.delete')}
        cancelLabel={t('admin.cancel')}
        onConfirm={() => {
          if (!pending) return;
          const path = `/tables/${pending.table.id}`;
          mutation.mutate(
            pending.action === 'renew'
              ? { method: 'POST', path: `${path}/code` }
              : { method: 'DELETE', path },
          );
        }}
        onClose={() => setPending(null)}
      />
    </div>
  );
}
