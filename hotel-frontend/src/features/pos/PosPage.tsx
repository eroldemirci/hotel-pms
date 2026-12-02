import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ChefHat, Receipt, Store, Utensils } from 'lucide-react';
import type { PosOrder, PosProduct } from '@/types';
import { posApi } from '@/api/services/operations.service';
import { formatDateTime, formatMoney, formatNumber } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { summaryApi } from '@/api/services/summary.service';
import { Badge, Card, DataList, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Drawer, Tabs } from '@/components/ui/overlay';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { ChartCard, SeriesBarChart } from '@/components/charts';
import { withColors } from '@/components/charts/series';

export default function PosPage() {
  const { t } = useTranslation(['pos', 'common', 'reservations']);
  const L = useLabels();
  const outletSeries = useMemo(
    () => withColors([{ key: 'revenue', label: t('revenue'), format: 'currency' as const }]),
    [t],
  );
  const [tab, setTab] = useState<'orders' | 'products'>('orders');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [outletId, setOutletId] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<PosOrder | null>(null);

  const outlets = useQuery({ queryKey: ['posOutlets'], queryFn: posApi.outlets });
  const orders = useQuery({
    queryKey: ['posOrders', page, search, outletId, status],
    queryFn: () =>
      posApi.orders({ page, pageSize: 20, search, outletId: outletId || undefined, status: status || undefined }),
  });
  const products = useQuery({
    queryKey: ['posProducts', outletId],
    queryFn: () => posApi.products(outletId || undefined),
  });

  const { data: summary } = useQuery({ queryKey: ['posOrders', 'summary'], queryFn: summaryApi.pos });
  const openOrders = summary?.openChecks ?? 0;

  const outletRevenue = (outlets.data ?? []).map((outlet) => ({
    name: outlet.name,
    revenue: summary?.revenueByOutlet[outlet.id] ?? 0,
  }));

  const orderColumns: Column<PosOrder>[] = [
    {
      key: 'code',
      header: t('columns.check'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.code}</p>
          <p className="text-xs text-ink-subtle">{row.tableName ?? row.outletName}</p>
        </div>
      ),
    },
    { key: 'outlet', header: t('columns.outlet'), hideBelow: 'md', cell: (row) => row.outletName },
    {
      key: 'guest',
      header: t('common:fields.guest'),
      cell: (row) =>
        row.roomNumber ? (
          <div>
            <p className="text-sm text-ink">
              {t('common:fields.room')} {row.roomNumber}
            </p>
            <p className="truncate text-xs text-ink-subtle">{row.guestName}</p>
          </div>
        ) : (
          <span className="text-sm text-ink-muted">{t('walkIn')}</span>
        ),
    },
    { key: 'lines', header: t('columns.items'), align: 'center', hideBelow: 'lg', cell: (row) => row.lines.length },
    { key: 'covers', header: t('columns.covers'), align: 'center', hideBelow: 'xl', cell: (row) => row.covers },
    {
      key: 'opened',
      header: t('columns.openedAt'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => formatDateTime(row.openedAt),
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
      cell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <Badge tone={L.posOrderStatus.tone(row.status)}>{L.posOrderStatus.label(row.status)}</Badge>
          {row.chargeToFolioId ? (
            <Badge tone="gold" size="sm">
              {t('chargedToRoom')}
            </Badge>
          ) : null}
        </div>
      ),
    },
  ];

  const productColumns: Column<PosProduct>[] = [
    {
      key: 'name',
      header: t('columns.product'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-ink-subtle">{row.code}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: t('common:fields.category'),
      cell: (row) => (
        <Badge tone="neutral" size="sm">
          {row.categoryName}
        </Badge>
      ),
    },
    {
      key: 'outlet',
      header: t('columns.outlet'),
      hideBelow: 'md',
      cell: (row) => outlets.data?.find((outlet) => outlet.id === row.outletId)?.name ?? '—',
    },
    {
      key: 'tax',
      header: t('reservations:detail.vat'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => `${row.taxRate}%`,
    },
    {
      key: 'price',
      header: t('common:fields.price'),
      align: 'right',
      cell: (row) => <span className="font-medium text-ink">{formatMoney(row.price)}</span>,
    },
  ];

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('stats.totalRevenue')}
          value={formatMoney(summary?.revenue ?? 0, 'TRY', true)}
          icon={<Store className="size-4" />}
          tone="success"
        />
        <MiniStat
          label={t('stats.averageCheck')}
          value={formatMoney(summary?.averageCheck ?? 0)}
          icon={<Receipt className="size-4" />}
          tone="brand"
        />
        <MiniStat label={t('stats.chargedToRoom')} value={formatNumber(summary?.chargedToRoom ?? 0)} tone="gold" />
        <MiniStat
          label={t('stats.openChecks')}
          value={openOrders}
          tone={openOrders ? 'warning' : 'success'}
          icon={<Utensils className="size-4" />}
        />
      </div>

      <div className="mb-4">
        <ChartCard
          title={t('chart.title')}
          description={t('chart.description')}
          series={outletSeries}
          data={outletRevenue}
          labelKey="name"
          height={220}
        >
          <SeriesBarChart data={outletRevenue} series={outletSeries} labelKey="name" layout="vertical" />
        </ChartCard>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'orders', label: t('tabs.orders'), count: summary?.orderCount },
          { value: 'products', label: t('tabs.products'), count: summary?.productCount },
        ]}
      />

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-4">
          <Field label={t('common:actions.search')} className="sm:col-span-2">
            <SearchInput
              placeholder={t('searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label={t('columns.outlet')}>
            <Select
              value={outletId}
              onChange={(event) => {
                setOutletId(event.target.value);
                setPage(1);
              }}
              placeholder={t('allOutlets')}
              options={(outlets.data ?? []).map((outlet) => ({ value: outlet.id, label: outlet.name }))}
            />
          </Field>
          {tab === 'orders' ? (
            <Field label={t('common:fields.status')}>
              <Select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                placeholder={t('allStatuses')}
                options={L.posOrderStatus.options}
              />
            </Field>
          ) : null}
        </div>

        {tab === 'orders' ? (
          <>
            <DataTable
              columns={orderColumns}
              rows={orders.data?.items ?? []}
              loading={orders.isLoading}
              rowKey={(row) => row.id}
              onRowClick={setSelected}
              emptyTitle={t('emptyOrders')}
            />
            {orders.data ? (
              <Pagination
                page={orders.data.page}
                totalPages={orders.data.totalPages}
                total={orders.data.total}
                pageSize={orders.data.pageSize}
                onChange={setPage}
              />
            ) : null}
          </>
        ) : (
          <DataTable
            columns={productColumns}
            rows={products.data ?? []}
            loading={products.isLoading}
            rowKey={(row) => row.id}
          />
        )}
      </Card>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.code ?? ''}
        description={selected ? `${selected.outletName}${selected.tableName ? ` · ${selected.tableName}` : ''}` : ''}
        width="sm"
      >
        {selected ? (
          <div className="space-y-5">
            <DataList
              columns={2}
              items={[
                { label: t('columns.openedAt'), value: formatDateTime(selected.openedAt) },
                { label: t('detail.closedAt'), value: selected.closedAt ? formatDateTime(selected.closedAt) : '—' },
                { label: t('detail.waiter'), value: selected.waiterName },
                { label: t('columns.covers'), value: selected.covers },
                { label: t('reservations:columns.payment'), value: selected.paymentMethod ?? '—' },
                { label: t('common:fields.room'), value: selected.roomNumber ?? '—' },
              ]}
            />

            <div className="overflow-hidden rounded-lg border border-line">
              <table className="w-full text-sm">
                <thead className="bg-surface-2">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('columns.product')}
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('common:fields.quantity')}
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('common:fields.amount')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selected.lines.map((line) => (
                    <tr key={line.id} className="border-t border-line">
                      <td className="px-3 py-2 text-ink">{line.productName}</td>
                      <td className="px-3 py-2 text-right tabular text-ink">{line.quantity}</td>
                      <td className="px-3 py-2 text-right tabular text-ink">{formatMoney(line.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('detail.subtotal')}</span>
                <span className="tabular text-ink">{formatMoney(selected.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('reservations:detail.vat')}</span>
                <span className="tabular text-ink">{formatMoney(selected.taxTotal)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-1.5 font-semibold">
                <span className="text-ink">{t('common:fields.total')}</span>
                <span className="tabular text-ink">{formatMoney(selected.grandTotal)}</span>
              </div>
            </div>

            {selected.chargeToFolioId ? (
              <div className="flex items-start gap-2 rounded-lg bg-gold-soft px-3 py-2.5 text-sm text-gold-ink">
                <ChefHat className="mt-0.5 size-4 shrink-0" />
                <p>{t('detail.chargedNotice', { room: selected.roomNumber })}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
