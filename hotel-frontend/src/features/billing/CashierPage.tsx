import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Banknote, Lock, Scale, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import type { CashierShift } from '@/types';
import { billingApi } from '@/api/services/billing.service';
import { formatDateTime, formatMoney } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { Badge, Card, CardHeader, DataList, PageHeader } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

export default function CashierPage() {
  const { t } = useTranslation(['billing', 'common']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [closing, setClosing] = useState<CashierShift | null>(null);
  const [countedCash, setCountedCash] = useState('');

  const { data: shifts, isLoading } = useQuery({ queryKey: ['cashierShifts'], queryFn: billingApi.cashierShifts });

  const closeMutation = useMutation({
    mutationFn: () => billingApi.closeShift(closing!.id, Number(countedCash)),
    onSuccess: (shift) => {
      const variance = shift.variance ?? 0;
      toast[variance === 0 ? 'success' : 'warning'](
        variance === 0
          ? t('cashier.closedBalanced')
          : t('cashier.closedWithVariance', { amount: formatMoney(variance) }),
      );
      setClosing(null);
      setCountedCash('');
      void queryClient.invalidateQueries({ queryKey: ['cashierShifts'] });
    },
  });

  const openShift = shifts?.find((shift) => shift.status === 'open');
  const closed = shifts?.filter((shift) => shift.status === 'closed') ?? [];
  const totalVariance = closed.reduce((acc, shift) => acc + (shift.variance ?? 0), 0);
  const withVariance = closed.filter((shift) => (shift.variance ?? 0) !== 0).length;

  const columns: Column<CashierShift>[] = [
    {
      key: 'user',
      header: t('cashier.cashier'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.userName}</p>
          <p className="text-xs text-ink-subtle">{formatDateTime(row.openedAt)}</p>
        </div>
      ),
    },
    {
      key: 'closed',
      header: t('cashier.closedAt'),
      hideBelow: 'md',
      cell: (row) => (row.closedAt ? formatDateTime(row.closedAt) : '—'),
    },
    {
      key: 'float',
      header: t('cashier.openingFloat'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => formatMoney(row.openingFloat),
    },
    {
      key: 'expected',
      header: t('cashier.expectedCash'),
      align: 'right',
      cell: (row) => formatMoney(row.expectedCash),
    },
    {
      key: 'counted',
      header: t('cashier.countedCash'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => (row.countedCash !== undefined ? formatMoney(row.countedCash) : '—'),
    },
    {
      key: 'variance',
      header: t('cashier.variance'),
      align: 'right',
      cell: (row) => {
        if (row.variance === undefined) return <span className="text-ink-subtle">—</span>;
        const tone =
          row.variance === 0 ? 'text-success' : Math.abs(row.variance) > 200 ? 'text-danger' : 'text-warning';
        return <span className={`font-medium ${tone}`}>{formatMoney(row.variance)}</span>;
      },
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <Badge tone={row.status === 'open' ? 'info' : 'neutral'} dot>
          {row.status === 'open' ? t('cashier.open') : t('cashier.closed')}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      cell: (row) =>
        row.status === 'open' ? (
          <Button
            size="sm"
            icon={<Lock className="size-4" />}
            onClick={() => {
              setClosing(row);
              setCountedCash(String(row.expectedCash));
            }}
          >
            {t('cashier.closeShift')}
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader title={t('cashier.title')} description={t('cashier.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('cashier.stats.openShift')}
          value={openShift ? 1 : 0}
          icon={<Wallet className="size-4" />}
          tone={openShift ? 'info' : 'neutral'}
        />
        <MiniStat label={t('cashier.stats.closedShifts')} value={closed.length} tone="neutral" />
        <MiniStat
          label={t('cashier.stats.withVariance')}
          value={withVariance}
          tone={withVariance ? 'warning' : 'success'}
          icon={<Scale className="size-4" />}
        />
        <MiniStat
          label={t('cashier.stats.totalVariance')}
          value={formatMoney(totalVariance)}
          tone={Math.abs(totalVariance) > 500 ? 'danger' : 'success'}
          icon={<Banknote className="size-4" />}
        />
      </div>

      {openShift ? (
        <Card className="mb-4 border-info/40">
          <CardHeader
            title={t('cashier.stats.openShift')}
            description={`${openShift.userName} · ${formatDateTime(openShift.openedAt)}`}
          />
          <div className="p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(openShift.totalsByMethod).map(([method, amount]) => (
                <div key={method} className="rounded-lg border border-line px-3 py-2.5">
                  <p className="text-xs text-ink-subtle">{L.paymentMethod.label(method)}</p>
                  <p className="mt-0.5 text-lg font-semibold text-ink tabular">{formatMoney(amount, 'TRY', true)}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <Button
                icon={<Lock className="size-4" />}
                onClick={() => {
                  setClosing(openShift);
                  setCountedCash(String(openShift.expectedCash));
                }}
              >
                {t('cashier.closeShift')}
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <CardHeader title={t('cashier.history')} description={t('cashier.historyDescription')} />
        <DataTable columns={columns} rows={shifts ?? []} loading={isLoading} rowKey={(row) => row.id} />
      </Card>

      <Modal
        open={Boolean(closing)}
        onClose={() => setClosing(null)}
        title={t('cashier.countTitle')}
        description={
          closing ? `${closing.userName} · ${t('cashier.openedAt', { date: formatDateTime(closing.openedAt) })}` : ''
        }
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setClosing(null)}>
              {t('common:actions.cancel')}
            </Button>
            <Button loading={closeMutation.isPending} onClick={() => closeMutation.mutate()}>
              {t('common:actions.close')}
            </Button>
          </>
        }
      >
        {closing ? (
          <div className="space-y-4">
            <DataList
              columns={2}
              items={[
                { label: t('cashier.openingFloat'), value: formatMoney(closing.openingFloat) },
                { label: t('cashier.expectedCash'), value: formatMoney(closing.expectedCash) },
                ...Object.entries(closing.totalsByMethod).map(([method, amount]) => ({
                  label: L.paymentMethod.label(method),
                  value: formatMoney(amount),
                })),
              ]}
            />
            <Field label={t('cashier.countedCash')} hint={t('cashier.countedCashHint')}>
              <Input type="number" value={countedCash} onChange={(event) => setCountedCash(event.target.value)} />
            </Field>
            {countedCash ? (
              <div
                className={`rounded-lg px-3 py-2.5 text-sm ${
                  Number(countedCash) === closing.expectedCash
                    ? 'bg-success-soft text-success-ink'
                    : 'bg-warning-soft text-warning-ink'
                }`}
              >
                {t('cashier.variance')}: {formatMoney(Number(countedCash) - closing.expectedCash)}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}
