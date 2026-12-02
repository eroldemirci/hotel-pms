import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { FileCheck2, FileText, Send, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import type { Invoice } from '@/types';
import { billingApi } from '@/api/services/billing.service';
import { formatDate, formatMoney } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { summaryApi } from '@/api/services/summary.service';
import { Badge, Card, CardHeader, DataList, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Drawer } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

export default function InvoicesPage() {
  const { t } = useTranslation(['billing', 'common', 'reservations', 'pos']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const invoiceTypeLabel = (type: Invoice['type']) => t(`invoices.types.${type}`);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<Invoice | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', page, search, status],
    queryFn: () => billingApi.invoices({ page, pageSize: 20, search, status: status || undefined }),
  });

  const issueMutation = useMutation({
    mutationFn: (id: string) => billingApi.issueInvoice(id),
    onSuccess: (invoice) => {
      toast.success(t('invoices.sent', { number: invoice.number }));
      setSelected(invoice);
      void queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  const { data: summary } = useQuery({ queryKey: ['invoices', 'summary'], queryFn: summaryApi.invoices });
  const overdue = summary?.overdueCount ?? 0;
  const rejected = summary?.rejectedCount ?? 0;

  const columns: Column<Invoice>[] = [
    {
      key: 'number',
      header: t('invoices.number'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink tabular">{row.number}</p>
          <p className="text-xs text-ink-subtle">{invoiceTypeLabel(row.type)}</p>
        </div>
      ),
    },
    {
      key: 'billTo',
      header: t('invoices.billTo'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm text-ink">{row.billTo.name}</p>
          {row.billTo.taxNumber ? (
            <p className="text-xs text-ink-subtle tabular">
              {t('invoices.taxNumberShort', { number: row.billTo.taxNumber })}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'issue',
      header: t('invoices.issueDate'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatDate(row.issueDate),
    },
    {
      key: 'due',
      header: t('invoices.dueDate'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => (
        <span className={row.status === 'overdue' ? 'font-medium text-danger' : 'text-ink'}>
          {formatDate(row.dueDate)}
        </span>
      ),
    },
    {
      key: 'total',
      header: t('common:fields.amount'),
      align: 'right',
      cell: (row) => <span className="font-medium text-ink">{formatMoney(row.grandTotal)}</span>,
    },
    {
      key: 'balance',
      header: t('invoices.remaining'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => (
        <span className={row.balance > 0 ? 'text-danger' : 'text-success'}>{formatMoney(row.balance)}</span>
      ),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <Badge tone={L.invoiceStatus.tone(row.status)}>{L.invoiceStatus.label(row.status)}</Badge>
          {row.eInvoiceStatus === 'rejected' ? (
            <Badge tone="danger" size="sm">
              {t('invoices.taxAuthorityRejected')}
            </Badge>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('invoices.title')} description={t('invoices.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('invoices.stats.issued')}
          value={summary?.issuedCount ?? 0}
          icon={<FileText className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('common:fields.total')}
          value={formatMoney(summary?.issuedAmount ?? 0, 'TRY', true)}
          tone="success"
        />
        <MiniStat
          label={t('invoices.stats.outstanding')}
          value={formatMoney(summary?.outstanding ?? 0, 'TRY', true)}
          tone="warning"
        />
        <MiniStat
          label={t('invoices.stats.overdueRejected')}
          value={`${overdue} / ${rejected}`}
          tone={overdue || rejected ? 'danger' : 'success'}
          icon={<TriangleAlert className="size-4" />}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-3">
          <Field label={t('common:actions.search')} className="sm:col-span-2">
            <SearchInput
              placeholder={t('invoices.searchPlaceholder')}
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
              options={L.invoiceStatus.options}
            />
          </Field>
        </div>

        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          rowKey={(row) => row.id}
          onRowClick={setSelected}
          emptyTitle={t('invoices.empty')}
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

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.number ?? ''}
        description={selected?.billTo.name}
        width="md"
        footer={
          selected?.status === 'draft' ? (
            <Button
              icon={<Send className="size-4" />}
              loading={issueMutation.isPending}
              onClick={() => issueMutation.mutate(selected.id)}
            >
              {t('invoices.sendAction')}
            </Button>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge tone={L.invoiceStatus.tone(selected.status)} dot>
                {L.invoiceStatus.label(selected.status)}
              </Badge>
              <Badge tone="neutral">{invoiceTypeLabel(selected.type)}</Badge>
              {selected.eInvoiceStatus ? (
                <Badge
                  tone={
                    selected.eInvoiceStatus === 'accepted'
                      ? 'success'
                      : selected.eInvoiceStatus === 'rejected'
                        ? 'danger'
                        : 'info'
                  }
                >
                  {t(`invoices.eInvoiceStatuses.${selected.eInvoiceStatus}`)}
                </Badge>
              ) : null}
            </div>

            <DataList
              columns={2}
              items={[
                { label: t('invoices.billTo'), value: selected.billTo.name },
                {
                  label: t('invoices.taxOfficeNumber'),
                  value: selected.billTo.taxOffice
                    ? `${selected.billTo.taxOffice} · ${selected.billTo.taxNumber}`
                    : '—',
                },
                { label: t('invoices.address'), value: selected.billTo.address },
                { label: t('common:fields.email'), value: selected.billTo.email },
                { label: t('invoices.issueDate'), value: formatDate(selected.issueDate) },
                { label: t('invoices.dueDate'), value: formatDate(selected.dueDate) },
                { label: t('reservations:columns.reservation'), value: selected.reservationCode ?? '—' },
                { label: t('invoices.eInvoiceUuid'), value: selected.eInvoiceUuid ?? '—' },
              ]}
            />

            <Card className="overflow-hidden">
              <CardHeader title={t('invoices.lines')} icon={<FileCheck2 className="size-4.5" />} />
              <table className="w-full text-sm">
                <thead className="bg-surface-2">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('common:fields.description')}
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('common:fields.quantity')}
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('reservations:detail.unitPrice')}
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('reservations:detail.vat')}
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('common:fields.amount')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selected.lines.map((line, index) => (
                    <tr key={index} className="border-t border-line">
                      <td className="px-3 py-2 text-ink">{line.description}</td>
                      <td className="px-3 py-2 text-right tabular text-ink">{line.quantity}</td>
                      <td className="px-3 py-2 text-right tabular text-ink">{formatMoney(line.unitPrice)}</td>
                      <td className="px-3 py-2 text-right tabular text-ink-muted">{line.taxRate}%</td>
                      <td className="px-3 py-2 text-right tabular font-medium text-ink">{formatMoney(line.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('pos:detail.subtotal')}</span>
                <span className="tabular text-ink">{formatMoney(selected.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('reservations:detail.vat')}</span>
                <span className="tabular text-ink">{formatMoney(selected.taxTotal)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-1.5 font-semibold">
                <span className="text-ink">{t('reservations:detail.grandTotal')}</span>
                <span className="tabular text-ink">{formatMoney(selected.grandTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('reservations:detail.collected')}</span>
                <span className="tabular text-success">{formatMoney(selected.paidAmount)}</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span className="text-ink">{t('invoices.remaining')}</span>
                <span className={selected.balance > 0 ? 'tabular text-danger' : 'tabular text-success'}>
                  {formatMoney(selected.balance)}
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
