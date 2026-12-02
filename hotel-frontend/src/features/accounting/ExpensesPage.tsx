import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Check, CircleDollarSign, FileClock, X } from 'lucide-react';
import { toast } from 'sonner';
import type { Expense } from '@/types';
import { accountingApi } from '@/api/services/accounting.service';
import { dayIso } from '@/lib/dates';
import { formatDate, formatMoney, lower } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { summaryApi } from '@/api/services/summary.service';
import { Badge, Card, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { ChartCard, SeriesBarChart } from '@/components/charts';
import { withColors } from '@/components/charts/series';

export default function ExpensesPage() {
  const { t } = useTranslation(['accounting', 'common']);
  const L = useLabels();
  const categorySeries = useMemo(
    () => withColors([{ key: 'amount', label: t('expenses.amountSeries'), format: 'currency' as const }]),
    [t],
  );
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState(dayIso(-90));
  const [to, setTo] = useState(dayIso(0));

  const { data, isLoading } = useQuery({
    queryKey: ['expenses', page, search, status, from, to],
    queryFn: () => accountingApi.expenses({ page, pageSize: 20, search, status: status || undefined, from, to }),
  });

  const decide = useMutation({
    mutationFn: ({ id, next }: { id: string; next: Expense['status'] }) =>
      accountingApi.updateExpense(id, { status: next }),
    onSuccess: (expense) => {
      toast.success(`${expense.code} ${lower(L.expenseStatus.label(expense.status))}.`);
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
    },
  });

  const { data: summary } = useQuery({ queryKey: ['expenses', 'summary'], queryFn: summaryApi.expenses });
  const pendingCount = summary?.pendingCount ?? 0;

  const columns: Column<Expense>[] = [
    {
      key: 'code',
      header: t('expenses.expense'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{row.code}</p>
          <p className="truncate text-xs text-ink-subtle">{row.description}</p>
        </div>
      ),
    },
    {
      key: 'supplier',
      header: t('expenses.supplier'),
      hideBelow: 'md',
      cell: (row) => <span className="text-sm text-ink">{row.supplierName ?? '—'}</span>,
    },
    {
      key: 'category',
      header: t('common:fields.category'),
      hideBelow: 'lg',
      cell: (row) => (
        <Badge tone="neutral" size="sm">
          {row.categoryName}
        </Badge>
      ),
    },
    {
      key: 'costCenter',
      header: t('chart.costCenter'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-xs text-ink-muted">{row.costCenterName}</span>,
    },
    {
      key: 'date',
      header: t('common:fields.date'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => formatDate(row.date),
    },
    {
      key: 'due',
      header: t('expenses.dueDate'),
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => formatDate(row.dueDate),
    },
    {
      key: 'total',
      header: t('common:fields.amount'),
      align: 'right',
      cell: (row) => <span className="font-medium text-ink">{formatMoney(row.grandTotal)}</span>,
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => <Badge tone={L.expenseStatus.tone(row.status)}>{L.expenseStatus.label(row.status)}</Badge>,
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      cell: (row) =>
        row.status === 'pending' ? (
          <div className="flex justify-end gap-1">
            <Button
              size="xs"
              variant="success"
              icon={<Check className="size-3.5" />}
              onClick={() => decide.mutate({ id: row.id, next: 'approved' })}
            >
              {t('common:actions.approve')}
            </Button>
            <Button
              size="xs"
              variant="outline"
              icon={<X className="size-3.5" />}
              onClick={() => decide.mutate({ id: row.id, next: 'rejected' })}
            >
              {t('common:actions.reject')}
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader title={t('expenses.title')} description={t('expenses.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('expenses.stats.total')}
          value={formatMoney(summary?.total ?? 0, 'TRY', true)}
          icon={<CircleDollarSign className="size-4" />}
          tone="danger"
        />
        <MiniStat
          label={t('expenses.stats.paid')}
          value={formatMoney(summary?.paid ?? 0, 'TRY', true)}
          tone="success"
        />
        <MiniStat
          label={t('expenses.stats.pending')}
          value={pendingCount}
          tone={pendingCount ? 'warning' : 'success'}
          icon={<FileClock className="size-4" />}
        />
        <MiniStat
          label={t('expenses.stats.pendingAmount')}
          value={formatMoney(summary?.pendingAmount ?? 0, 'TRY', true)}
          tone="warning"
        />
      </div>

      <div className="mb-4">
        <ChartCard
          title={t('expenses.chartTitle')}
          description={t('expenses.chartDescription')}
          series={categorySeries}
          data={summary?.byCategory ?? []}
          labelKey="name"
          height={300}
        >
          <SeriesBarChart data={summary?.byCategory ?? []} series={categorySeries} labelKey="name" layout="vertical" />
        </ChartCard>
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-4">
          <Field label={t('common:actions.search')}>
            <SearchInput
              placeholder={t('expenses.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label={t('common:fields.status')}>
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              placeholder={t('allStatuses')}
              options={L.expenseStatus.options}
            />
          </Field>
          <Field label={t('common:fields.startDate')}>
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </Field>
          <Field label={t('common:fields.endDate')}>
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </Field>
        </div>

        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          rowKey={(row) => row.id}
          emptyTitle={t('expenses.empty')}
        />

        {data ? (
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
            onChange={setPage}
          />
        ) : null}
      </Card>
    </>
  );
}
