import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Banknote, CreditCard, Download, Landmark } from 'lucide-react';
import { toast } from 'sonner';
import type { Payment, PaymentMethod } from '@/types';
import { billingApi } from '@/api/services/billing.service';
import { dayIso } from '@/lib/dates';
import { formatDateTime, formatMoney } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { downloadBlob, toCsv } from '@/lib/utils';
import { summaryApi } from '@/api/services/summary.service';
import { Badge, Card, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { ChartCard, SeriesBarChart } from '@/components/charts';
import { withColors } from '@/components/charts/series';

export default function PaymentsPage() {
  const { t } = useTranslation(['billing', 'common']);
  const L = useLabels();
  const methodSeries = useMemo(
    () => withColors([{ key: 'amount', label: t('payments.amountSeries'), format: 'currency' as const }]),
    [t],
  );
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('');
  const [from, setFrom] = useState(dayIso(-30));
  const [to, setTo] = useState(dayIso(0));

  const { data, isLoading } = useQuery({
    queryKey: ['payments', page, search, method, from, to],
    queryFn: () => billingApi.payments({ page, pageSize: 25, search, method: method || undefined, from, to }),
  });

  const { data: summary } = useQuery({
    queryKey: ['payments', 'summary', from, to],
    queryFn: () => summaryApi.payments({ from, to }),
  });

  const byMethod = L.paymentMethod.options
    .map((option) => ({ name: option.label, amount: summary?.byMethod[option.value as PaymentMethod] ?? 0 }))
    .filter((row) => row.amount > 0);

  const columns: Column<Payment>[] = [
    {
      key: 'code',
      header: t('payments.payment'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.code}</p>
          <p className="text-xs text-ink-subtle">{row.transactionRef}</p>
        </div>
      ),
    },
    {
      key: 'guest',
      header: t('payments.guestOrCompany'),
      cell: (row) => <span className="text-sm text-ink">{row.guestName}</span>,
    },
    {
      key: 'method',
      header: t('payments.method'),
      cell: (row) => (
        <div>
          <Badge tone={L.paymentMethod.tone(row.method)}>{L.paymentMethod.label(row.method)}</Badge>
          {row.cardBrand ? (
            <p className="mt-0.5 text-[11px] text-ink-subtle">
              {row.cardBrand} ···· {row.cardLast4}
              {row.installments && row.installments > 1
                ? ` · ${t('payments.installments', { count: row.installments })}`
                : ''}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'received',
      header: t('common:fields.date'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatDateTime(row.receivedAt),
    },
    {
      key: 'by',
      header: t('payments.receivedBy'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-sm text-ink-muted">{row.receivedBy}</span>,
    },
    {
      key: 'amount',
      header: t('common:fields.amount'),
      align: 'right',
      cell: (row) => <span className="font-semibold text-ink">{formatMoney(row.amount, row.currency)}</span>,
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => {
        const tone = { completed: 'success', pending: 'warning', failed: 'danger', refunded: 'neutral' } as const;
        return (
          <Badge tone={tone[row.status]} size="sm">
            {t(`payments.statuses.${row.status}`)}
          </Badge>
        );
      },
    },
  ];

  const exportCsv = () => {
    const rows = (data?.items ?? []).map((payment) => ({
      [t('common:fields.code')]: payment.code,
      [t('common:fields.guest')]: payment.guestName,
      [t('payments.method')]: L.paymentMethod.label(payment.method),
      [t('common:fields.amount')]: payment.amount,
      [t('common:fields.date')]: payment.receivedAt,
      [t('payments.receivedBy')]: payment.receivedBy,
    }));
    downloadBlob(`${t('payments.exportFileName')}-${dayIso(0)}.csv`, toCsv(rows));
    toast.success(t('payments.exportSuccess'));
  };

  return (
    <>
      <PageHeader
        title={t('payments.title')}
        description={t('payments.description')}
        actions={
          <Button variant="outline" icon={<Download className="size-4" />} onClick={exportCsv}>
            {t('common:actions.export')}
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('payments.stats.total')}
          value={formatMoney(summary?.total ?? 0, 'TRY', true)}
          tone="success"
        />
        <MiniStat
          label={t('payments.stats.cash')}
          value={formatMoney(summary?.cash ?? 0, 'TRY', true)}
          icon={<Banknote className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('payments.stats.card')}
          value={formatMoney(summary?.card ?? 0, 'TRY', true)}
          icon={<CreditCard className="size-4" />}
          tone="info"
        />
        <MiniStat
          label={t('payments.stats.transactions')}
          value={summary?.count ?? 0}
          icon={<Landmark className="size-4" />}
          tone="neutral"
        />
      </div>

      <div className="mb-4">
        <ChartCard
          title={t('payments.chartTitle')}
          description={t('payments.chartDescription')}
          series={methodSeries}
          data={byMethod}
          labelKey="name"
          height={240}
        >
          <SeriesBarChart data={byMethod} series={methodSeries} labelKey="name" layout="vertical" />
        </ChartCard>
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-4">
          <Field label={t('common:actions.search')}>
            <SearchInput
              placeholder={t('payments.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label={t('payments.method')}>
            <Select
              value={method}
              onChange={(event) => {
                setMethod(event.target.value);
                setPage(1);
              }}
              placeholder={t('payments.allMethods')}
              options={L.paymentMethod.options}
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
          emptyTitle={t('payments.empty')}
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
