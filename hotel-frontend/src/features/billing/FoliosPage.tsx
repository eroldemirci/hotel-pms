import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BadgeDollarSign, CreditCard, Plus, Receipt, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Folio, FolioItemCategory, PaymentMethod } from '@/types';
import { billingApi } from '@/api/services/billing.service';
import { formatDate, formatDateTime, formatMoney } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { summaryApi } from '@/api/services/summary.service';
import { invalidatePaymentData } from '@/api/queries';
import { Badge, Card, CardHeader, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Drawer, Modal } from '@/components/ui/overlay';
import { Button, IconButton } from '@/components/ui/Button';
import { Checkbox, Field, Input, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

function PostChargeModal({ folioId, open, onClose }: { folioId: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation(['billing', 'common', 'reservations']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<FolioItemCategory>('food_beverage');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [taxRate, setTaxRate] = useState('10');

  const mutation = useMutation({
    mutationFn: () =>
      billingApi.postCharge(folioId, {
        category,
        description: description || L.folioCategory.label(category),
        quantity: Number(quantity),
        unitPrice: Number(unitPrice),
        taxRate: Number(taxRate),
      }),
    onSuccess: () => {
      toast.success(t('folios.chargePosted'));
      void queryClient.invalidateQueries({ queryKey: ['folio'] });
      void queryClient.invalidateQueries({ queryKey: ['folios'] });
      onClose();
      setDescription('');
      setUnitPrice('');
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('folios.postCharge')}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button loading={mutation.isPending} disabled={!unitPrice} onClick={() => mutation.mutate()}>
            {t('folios.post')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={t('common:fields.category')}>
          <Select
            value={category}
            onChange={(event) => setCategory(event.target.value as FolioItemCategory)}
            options={L.folioCategory.options.filter((option) => !['payment', 'refund', 'tax'].includes(option.value))}
          />
        </Field>
        <Field label={t('common:fields.description')}>
          <Input value={description} onChange={(event) => setDescription(event.target.value)} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label={t('common:fields.quantity')}>
            <Input type="number" min={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          </Field>
          <Field label={t('folios.unitPrice')}>
            <Input type="number" value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} />
          </Field>
          <Field label={t('folios.vatRate')}>
            <Input type="number" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  );
}

function AddPaymentModal({ folio, open, onClose }: { folio: Folio | null; open: boolean; onClose: () => void }) {
  const { t } = useTranslation(['billing', 'common']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [method, setMethod] = useState<PaymentMethod>('credit_card');
  const [amount, setAmount] = useState('');

  const mutation = useMutation({
    mutationFn: () => billingApi.addPayment(folio!.id, { method, amount: Number(amount) }),
    onSuccess: () => {
      toast.success(t('folios.paymentSaved'));
      void invalidatePaymentData(queryClient);
      onClose();
      setAmount('');
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('folios.takePayment')}
      description={folio ? `${folio.guestName} · ${t('common:fields.balance')} ${formatMoney(folio.balance)}` : ''}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button loading={mutation.isPending} disabled={!amount} onClick={() => mutation.mutate()}>
            {t('folios.savePayment')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={t('folios.paymentMethod')}>
          <Select
            value={method}
            onChange={(event) => setMethod(event.target.value as PaymentMethod)}
            options={L.paymentMethod.options}
          />
        </Field>
        <Field label={t('common:fields.amount')}>
          <Input
            type="number"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder={String(folio?.balance ?? '')}
          />
        </Field>
        <Checkbox
          label={t('folios.collectFullBalance')}
          checked={Number(amount) === folio?.balance}
          onChange={(event) => setAmount(event.target.checked ? String(folio?.balance ?? 0) : '')}
        />
      </div>
    </Modal>
  );
}

export default function FoliosPage() {
  const { t } = useTranslation(['billing', 'common']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [onlyBalance, setOnlyBalance] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const folios = useQuery({
    queryKey: ['folios', page, search, status, onlyBalance],
    queryFn: () =>
      billingApi.folios({ page, pageSize: 20, search, status: status || undefined, onlyWithBalance: onlyBalance }),
  });

  const detail = useQuery({
    queryKey: ['folio', selectedId],
    queryFn: () => billingApi.folio(selectedId!),
    enabled: Boolean(selectedId),
  });

  const voidMutation = useMutation({
    mutationFn: (itemId: string) => billingApi.voidItem(selectedId!, itemId, t('folios.voidReason')),
    onSuccess: () => {
      toast.success(t('folios.itemVoided'));
      void queryClient.invalidateQueries({ queryKey: ['folio'] });
    },
  });

  const { data: summary } = useQuery({ queryKey: ['folios', 'summary'], queryFn: summaryApi.folios });
  const highBalance = summary?.highBalanceCount ?? 0;

  const columns: Column<Folio>[] = [
    {
      key: 'code',
      header: t('folios.folio'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.code}</p>
          <p className="text-xs text-ink-subtle">{row.reservationCode}</p>
        </div>
      ),
    },
    {
      key: 'guest',
      header: t('common:fields.guest'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm text-ink">{row.guestName}</p>
          {row.roomNumber ? (
            <p className="text-xs text-ink-subtle">
              {t('common:fields.room')} {row.roomNumber}
            </p>
          ) : null}
        </div>
      ),
    },
    { key: 'items', header: t('folios.items'), align: 'center', hideBelow: 'lg', cell: (row) => row.items.length },
    {
      key: 'charges',
      header: t('folios.charges'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatMoney(row.chargesTotal),
    },
    {
      key: 'payments',
      header: t('folios.payments'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatMoney(row.paymentsTotal),
    },
    {
      key: 'balance',
      header: t('common:fields.balance'),
      align: 'right',
      cell: (row) => (
        <span className={row.balance > 0 ? 'font-semibold text-danger' : 'text-success'}>
          {formatMoney(row.balance)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => <Badge tone={L.folioStatus.tone(row.status)}>{L.folioStatus.label(row.status)}</Badge>,
    },
  ];

  return (
    <>
      <PageHeader title={t('folios.title')} description={t('folios.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('folios.stats.open')}
          value={summary?.openCount ?? 0}
          icon={<Receipt className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('folios.stats.openBalance')}
          value={formatMoney(summary?.openBalance ?? 0, 'TRY', true)}
          tone="danger"
          icon={<BadgeDollarSign className="size-4" />}
        />
        <MiniStat
          label={t('folios.stats.cityLedger')}
          value={formatMoney(summary?.cityLedger ?? 0, 'TRY', true)}
          tone="gold"
        />
        <MiniStat
          label={t('folios.stats.highBalance')}
          value={highBalance}
          tone={highBalance ? 'warning' : 'success'}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-4">
          <Field label={t('common:actions.search')} className="sm:col-span-2">
            <SearchInput
              placeholder={t('folios.searchPlaceholder')}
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
              options={L.folioStatus.options}
            />
          </Field>
          <div className="flex items-end pb-2.5">
            <Checkbox
              label={t('folios.onlyWithBalance')}
              checked={onlyBalance}
              onChange={(event) => {
                setOnlyBalance(event.target.checked);
                setPage(1);
              }}
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={folios.data?.items ?? []}
          loading={folios.isLoading}
          rowKey={(row) => row.id}
          onRowClick={(row) => setSelectedId(row.id)}
          emptyTitle={t('folios.empty')}
        />

        {folios.data ? (
          <Pagination
            page={folios.data.page}
            totalPages={folios.data.totalPages}
            total={folios.data.total}
            pageSize={folios.data.pageSize}
            onChange={setPage}
          />
        ) : null}
      </Card>

      <Drawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail.data?.code ?? t('folios.folio')}
        description={
          detail.data
            ? `${detail.data.guestName}${detail.data.roomNumber ? ` · ${t('common:fields.room')} ${detail.data.roomNumber}` : ''}`
            : ''
        }
        width="lg"
        footer={
          detail.data?.status === 'open' ? (
            <>
              <Button variant="outline" icon={<Plus className="size-4" />} onClick={() => setChargeOpen(true)}>
                {t('folios.postCharge')}
              </Button>
              <Button icon={<CreditCard className="size-4" />} onClick={() => setPaymentOpen(true)}>
                {t('folios.takePayment')}
              </Button>
            </>
          ) : null
        }
      >
        {detail.data ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MiniStat label={t('folios.charges')} value={formatMoney(detail.data.chargesTotal, 'TRY', true)} />
              <MiniStat label={t('folios.tax')} value={formatMoney(detail.data.taxTotal, 'TRY', true)} />
              <MiniStat
                label={t('folios.payments')}
                value={formatMoney(detail.data.paymentsTotal, 'TRY', true)}
                tone="success"
              />
              <MiniStat
                label={t('common:fields.balance')}
                value={formatMoney(detail.data.balance, 'TRY', true)}
                tone={detail.data.balance > 0 ? 'danger' : 'success'}
              />
            </div>

            <Card className="overflow-hidden">
              <CardHeader
                title={t('folios.folioItems')}
                description={t('folios.recordCount', { count: detail.data.items.length })}
              />
              <div className="max-h-[50vh] overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-surface-2">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                        {t('common:fields.date')}
                      </th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                        {t('common:fields.description')}
                      </th>
                      <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                        {t('common:fields.amount')}
                      </th>
                      <th className="w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    {detail.data.items.map((item) => (
                      <tr key={item.id} className={item.voided ? 'opacity-50' : ''}>
                        <td className="border-t border-line px-3 py-2 text-ink-muted">
                          {formatDate(item.date, 'dd MMM')}
                        </td>
                        <td className="border-t border-line px-3 py-2">
                          <p className={item.voided ? 'text-ink line-through' : 'text-ink'}>{item.description}</p>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <Badge tone={L.folioCategory.tone(item.category)} size="sm">
                              {L.folioCategory.label(item.category)}
                            </Badge>
                            <span className="text-[11px] text-ink-subtle">{item.postedBy}</span>
                          </div>
                        </td>
                        <td className="border-t border-line px-3 py-2 text-right tabular font-medium text-ink">
                          {formatMoney(item.total)}
                        </td>
                        <td className="border-t border-line px-1 py-2 text-right">
                          {!item.voided && detail.data?.status === 'open' && item.category !== 'payment' ? (
                            <IconButton
                              label={t('folios.voidItem')}
                              size="xs"
                              onClick={() => voidMutation.mutate(item.id)}
                            >
                              <Undo2 className="size-3.5" />
                            </IconButton>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <p className="text-xs text-ink-subtle">
              {t('folios.openedOn', { date: formatDateTime(detail.data.createdAt) })}
              {detail.data.closedAt ? ` ${t('folios.closedOn', { date: formatDateTime(detail.data.closedAt) })}` : ''}
            </p>
          </div>
        ) : null}
      </Drawer>

      {selectedId ? (
        <PostChargeModal folioId={selectedId} open={chargeOpen} onClose={() => setChargeOpen(false)} />
      ) : null}
      <AddPaymentModal folio={detail.data ?? null} open={paymentOpen} onClose={() => setPaymentOpen(false)} />
    </>
  );
}
