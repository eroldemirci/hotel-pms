import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowDownToLine, ArrowUpFromLine, Boxes, PackageX, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import type { InventoryItem, PurchaseOrder, StockMovement, Supplier } from '@/types';
import { inventoryApi } from '@/api/services/operations.service';
import { formatDate, formatDateTime, formatMoney, formatNumber } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { summaryApi } from '@/api/services/summary.service';
import { navBadgesQuery } from '@/api/queries';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader, ProgressBar } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Modal, Tabs } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Checkbox, Field, Input, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

const MOVEMENT_TONE = {
  in: 'success',
  out: 'info',
  transfer: 'neutral',
  waste: 'danger',
  count_adjustment: 'warning',
} as const;

function AdjustModal({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  const { t } = useTranslation(['inventory', 'common']);
  const queryClient = useQueryClient();
  const [type, setType] = useState<StockMovement['type']>('in');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');

  const mutation = useMutation({
    mutationFn: () => inventoryApi.adjustStock(item!.id, { type, quantity: Number(quantity), note }),
    onSuccess: () => {
      toast.success(t('movementSaved'));
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
      void queryClient.invalidateQueries({ queryKey: navBadgesQuery.queryKey });
      onClose();
      setQuantity('');
      setNote('');
    },
  });

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={t('adjust.title')}
      description={
        item ? `${item.name} · ${t('adjust.current', { quantity: formatNumber(item.quantity), unit: item.unit })}` : ''
      }
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button loading={mutation.isPending} disabled={!quantity} onClick={() => mutation.mutate()}>
            {t('common:actions.save')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={t('adjust.movementType')}>
          <Select value={type} onChange={(event) => setType(event.target.value as StockMovement['type'])}>
            <option value="in">{t('movementTypes.in')}</option>
            <option value="out">{t('movementTypes.out')}</option>
            <option value="waste">{t('movementTypes.waste')}</option>
            <option value="count_adjustment">{t('movementTypes.count_adjustment')}</option>
          </Select>
        </Field>
        <Field label={t('common:fields.quantity')} hint={item ? t('adjust.unit', { unit: item.unit }) : undefined}>
          <Input type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
        </Field>
        <Field label={t('common:fields.description')}>
          <Input value={note} onChange={(event) => setNote(event.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

export default function InventoryPage() {
  const { t } = useTranslation(['inventory', 'common', 'guests']);
  const L = useLabels();
  const [tab, setTab] = useState<'items' | 'movements' | 'orders' | 'suppliers'>('items');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null);

  const warehouses = useQuery({ queryKey: ['warehouses'], queryFn: inventoryApi.warehouses });
  const items = useQuery({
    queryKey: ['inventory', 'items', page, search, warehouseId, lowStock],
    queryFn: () => inventoryApi.items({ page, pageSize: 20, search, warehouseId: warehouseId || undefined, lowStock }),
    enabled: tab === 'items',
  });
  const movements = useQuery({
    queryKey: ['inventory', 'movements', page],
    queryFn: () => inventoryApi.movements({ page, pageSize: 25 }),
    enabled: tab === 'movements',
  });
  const orders = useQuery({
    queryKey: ['inventory', 'orders', page, search],
    queryFn: () => inventoryApi.purchaseOrders({ page, pageSize: 20, search }),
    enabled: tab === 'orders',
  });
  const suppliers = useQuery({
    queryKey: ['inventory', 'suppliers', page, search],
    queryFn: () => inventoryApi.suppliers({ page, pageSize: 20, search }),
    enabled: tab === 'suppliers',
  });

  const { data: summary } = useQuery({ queryKey: ['inventory', 'summary'], queryFn: summaryApi.inventory });
  const lowStockCount = summary?.lowStock ?? 0;
  const openOrders = summary?.openOrders ?? 0;
  const expiring = summary?.expiringSoon ?? 0;

  const itemColumns: Column<InventoryItem>[] = [
    {
      key: 'name',
      header: t('columns.item'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.name}</p>
          <p className="truncate text-xs text-ink-subtle">
            {row.code} · {row.category}
          </p>
        </div>
      ),
    },
    {
      key: 'warehouse',
      header: t('columns.warehouse'),
      hideBelow: 'lg',
      cell: (row) => <span className="text-sm text-ink-muted">{row.warehouseName}</span>,
    },
    {
      key: 'quantity',
      header: t('columns.onHand'),
      align: 'right',
      cell: (row) => (
        <div>
          <p className={cn('font-medium', row.quantity < row.minQuantity ? 'text-danger' : 'text-ink')}>
            {formatNumber(row.quantity)} {row.unit}
          </p>
          <ProgressBar
            className="mt-1 w-24"
            value={(row.quantity / Math.max(1, row.maxQuantity)) * 100}
            tone={
              row.quantity < row.minQuantity ? 'danger' : row.quantity < row.minQuantity * 1.5 ? 'warning' : 'success'
            }
          />
        </div>
      ),
    },
    {
      key: 'min',
      header: t('columns.minLevel'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatNumber(row.minQuantity),
    },
    {
      key: 'cost',
      header: t('columns.averageCost'),
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => formatMoney(row.averageCost),
    },
    {
      key: 'value',
      header: t('columns.totalValue'),
      align: 'right',
      cell: (row) => <span className="font-medium text-ink">{formatMoney(row.totalValue, 'TRY', true)}</span>,
    },
    {
      key: 'expiry',
      header: t('columns.expiry'),
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => (row.expiryDate ? formatDate(row.expiryDate) : '—'),
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      cell: (row) => (
        <Button size="xs" variant="outline" onClick={() => setAdjustTarget(row)}>
          {t('movement')}
        </Button>
      ),
    },
  ];

  const movementColumns: Column<StockMovement>[] = [
    { key: 'date', header: t('common:fields.date'), cell: (row) => formatDateTime(row.date) },
    { key: 'item', header: t('columns.item'), cell: (row) => <span className="text-ink">{row.itemName}</span> },
    {
      key: 'type',
      header: t('common:fields.type'),
      cell: (row) => (
        <Badge tone={MOVEMENT_TONE[row.type]} size="sm">
          {t(`movementTypes.${row.type}`)}
        </Badge>
      ),
    },
    {
      key: 'quantity',
      header: t('common:fields.quantity'),
      align: 'right',
      cell: (row) => (
        <span className={row.type === 'in' ? 'text-success' : 'text-ink'}>
          {row.type === 'in' ? '+' : '-'}
          {formatNumber(row.quantity)}
        </span>
      ),
    },
    {
      key: 'cost',
      header: t('common:fields.amount'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatMoney(row.totalCost),
    },
    {
      key: 'department',
      header: t('common:fields.department'),
      hideBelow: 'lg',
      cell: (row) => <span className="text-sm text-ink-muted">{row.departmentName ?? '—'}</span>,
    },
    {
      key: 'by',
      header: t('columns.createdBy'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-sm text-ink-muted">{row.createdByName}</span>,
    },
  ];

  const orderColumns: Column<PurchaseOrder>[] = [
    {
      key: 'code',
      header: t('columns.order'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.code}</p>
          <p className="text-xs text-ink-subtle">{formatDate(row.orderDate)}</p>
        </div>
      ),
    },
    {
      key: 'supplier',
      header: t('columns.supplier'),
      cell: (row) => <span className="text-sm text-ink">{row.supplierName}</span>,
    },
    { key: 'lines', header: t('columns.lines'), align: 'center', hideBelow: 'md', cell: (row) => row.lines.length },
    {
      key: 'expected',
      header: t('columns.expectedDelivery'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => formatDate(row.expectedDate),
    },
    {
      key: 'total',
      header: t('common:fields.amount'),
      align: 'right',
      cell: (row) => <span className="font-medium text-ink">{formatMoney(row.grandTotal, 'TRY', true)}</span>,
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <Badge tone={L.purchaseOrderStatus.tone(row.status)}>{L.purchaseOrderStatus.label(row.status)}</Badge>
      ),
    },
  ];

  const supplierColumns: Column<Supplier>[] = [
    {
      key: 'name',
      header: t('columns.supplier'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.name}</p>
          <p className="truncate text-xs text-ink-subtle">
            {row.code} · {row.category}
          </p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: t('columns.contact'),
      hideBelow: 'md',
      cell: (row) => <span className="text-sm text-ink-muted">{row.contactName}</span>,
    },
    {
      key: 'phone',
      header: t('common:fields.phone'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-sm text-ink-muted">{row.phone}</span>,
    },
    {
      key: 'term',
      header: t('guests:companies.paymentTerm'),
      align: 'center',
      hideBelow: 'lg',
      cell: (row) => `${row.paymentTermDays} ${t('common:units.day', { count: row.paymentTermDays })}`,
    },
    {
      key: 'rating',
      header: t('columns.rating'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => `${row.rating.toFixed(1)} / 5`,
    },
    {
      key: 'balance',
      header: t('guests:companies.currentBalance'),
      align: 'right',
      cell: (row) => formatMoney(row.currentBalance, 'TRY', true),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <Badge tone={row.isActive ? 'success' : 'neutral'} size="sm">
          {row.isActive ? t('guests:companies.active') : t('guests:companies.inactive')}
        </Badge>
      ),
    },
  ];

  const active = { items, movements, orders, suppliers }[tab];

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('stats.stockValue')}
          value={formatMoney(summary?.totalValue ?? 0, 'TRY', true)}
          icon={<Boxes className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('stats.lowStock')}
          value={lowStockCount}
          tone={lowStockCount ? 'danger' : 'success'}
          icon={<TriangleAlert className="size-4" />}
        />
        <MiniStat
          label={t('stats.openOrders')}
          value={openOrders}
          tone="info"
          icon={<ArrowDownToLine className="size-4" />}
        />
        <MiniStat
          label={t('stats.expiringSoon')}
          value={expiring}
          tone={expiring ? 'warning' : 'success'}
          icon={<PackageX className="size-4" />}
        />
      </div>

      <Tabs
        value={tab}
        onChange={(value) => {
          setTab(value);
          setPage(1);
        }}
        className="mb-4"
        items={[
          { value: 'items', label: t('tabs.items'), count: summary?.itemCount },
          { value: 'movements', label: t('tabs.movements'), count: summary?.movementCount },
          { value: 'orders', label: t('tabs.orders'), count: summary?.purchaseOrderCount },
          { value: 'suppliers', label: t('tabs.suppliers'), count: summary?.supplierCount },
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
          {tab === 'items' ? (
            <>
              <Field label={t('columns.warehouse')}>
                <Select
                  value={warehouseId}
                  onChange={(event) => {
                    setWarehouseId(event.target.value);
                    setPage(1);
                  }}
                  placeholder={t('allWarehouses')}
                  options={(warehouses.data ?? []).map((warehouse) => ({ value: warehouse.id, label: warehouse.name }))}
                />
              </Field>
              <div className="flex items-end pb-2.5">
                <Checkbox
                  label={t('onlyLowStock')}
                  checked={lowStock}
                  onChange={(event) => {
                    setLowStock(event.target.checked);
                    setPage(1);
                  }}
                />
              </div>
            </>
          ) : null}
        </div>

        {tab === 'items' ? (
          <DataTable
            columns={itemColumns}
            rows={items.data?.items ?? []}
            loading={items.isLoading}
            rowKey={(row) => row.id}
            dense
          />
        ) : null}
        {tab === 'movements' ? (
          <DataTable
            columns={movementColumns}
            rows={movements.data?.items ?? []}
            loading={movements.isLoading}
            rowKey={(row) => row.id}
            dense
          />
        ) : null}
        {tab === 'orders' ? (
          <DataTable
            columns={orderColumns}
            rows={orders.data?.items ?? []}
            loading={orders.isLoading}
            rowKey={(row) => row.id}
          />
        ) : null}
        {tab === 'suppliers' ? (
          <DataTable
            columns={supplierColumns}
            rows={suppliers.data?.items ?? []}
            loading={suppliers.isLoading}
            rowKey={(row) => row.id}
          />
        ) : null}

        {active.data ? (
          <Pagination
            page={active.data.page}
            totalPages={active.data.totalPages}
            total={active.data.total}
            pageSize={active.data.pageSize}
            onChange={setPage}
          />
        ) : null}
      </Card>

      <Card className="mt-4">
        <CardHeader title={t('warehouseDistribution')} icon={<ArrowUpFromLine className="size-4.5" />} />
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {(warehouses.data ?? []).map((warehouse) => {
            const { itemCount, value } = summary?.byWarehouse[warehouse.id] ?? { itemCount: 0, value: 0 };
            return (
              <div key={warehouse.id} className="rounded-lg border border-line p-4">
                <p className="font-medium text-ink">{warehouse.name}</p>
                <p className="text-xs text-ink-subtle">{warehouse.responsibleName}</p>
                <p className="mt-2 text-lg font-semibold text-ink tabular">{formatMoney(value, 'TRY', true)}</p>
                <p className="text-xs text-ink-subtle">{t('itemCount', { count: itemCount })}</p>
              </div>
            );
          })}
        </div>
      </Card>

      <AdjustModal item={adjustTarget} onClose={() => setAdjustTarget(null)} />
    </>
  );
}
