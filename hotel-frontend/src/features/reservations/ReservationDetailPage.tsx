import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Ban, BedDouble, CreditCard, LogIn, Mail, Phone, Printer, Receipt, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { reservationsApi } from '@/api/services/reservations.service';
import { billingApi } from '@/api/services/billing.service';
import { invalidateBookingData } from '@/api/queries';
import { formatDate, formatDateTime, formatMoney } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { Avatar, Badge, Card, CardHeader, DataList, PageHeader, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Tabs } from '@/components/ui/overlay';
import { Field, Textarea } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

type TabKey = 'summary' | 'folio' | 'history';

export default function ReservationDetailPage() {
  const { t } = useTranslation(['reservations', 'common']);
  const L = useLabels();
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>('summary');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const { data: reservation, isLoading } = useQuery({
    queryKey: ['reservation', id],
    queryFn: () => reservationsApi.detail(id),
  });

  const { data: folio } = useQuery({
    queryKey: ['folio', reservation?.folioId],
    queryFn: () => billingApi.folio(reservation!.folioId),
    enabled: Boolean(reservation?.folioId),
  });

  const cancelMutation = useMutation({
    mutationFn: () => reservationsApi.cancel(id, cancelReason),
    onSuccess: (updated) => {
      toast.success(
        updated.cancellationFee
          ? t('detail.cancelledWithFee', { amount: formatMoney(updated.cancellationFee) })
          : t('detail.cancelled'),
      );
      setCancelOpen(false);
      void invalidateBookingData(queryClient);
    },
  });

  if (isLoading || !reservation) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const stay = reservation.roomStays[0];
  const canCheckIn = ['confirmed', 'option'].includes(reservation.status);
  const canCancel = !['cancelled', 'checked_out', 'no_show'].includes(reservation.status);

  return (
    <>
      <PageHeader
        title={reservation.code}
        breadcrumb={
          <Link to="/reservations" className="inline-flex items-center gap-1 hover:text-ink">
            <ArrowLeft className="size-3.5" />
            {t('list.title')}
          </Link>
        }
        description={`${reservation.primaryGuest.fullName} · ${formatDate(reservation.checkIn)} - ${formatDate(reservation.checkOut)}`}
        actions={
          <>
            <Button variant="outline" icon={<Printer className="size-4" />} onClick={() => window.print()}>
              {t('common:actions.print')}
            </Button>
            {canCancel ? (
              <Button variant="outline" icon={<Ban className="size-4" />} onClick={() => setCancelOpen(true)}>
                {t('detail.cancelReservation')}
              </Button>
            ) : null}
            {canCheckIn ? (
              <Button icon={<LogIn className="size-4" />} onClick={() => navigate('/front-desk')}>
                {t('detail.goToCheckIn')}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone={L.reservationStatus.tone(reservation.status)} dot>
          {L.reservationStatus.label(reservation.status)}
        </Badge>
        <Badge tone={L.bookingSource.tone(reservation.source)}>{L.bookingSource.label(reservation.source)}</Badge>
        <Badge tone="neutral">{L.paymentType.label(reservation.paymentType)}</Badge>
        {reservation.primaryGuest.vip ? <Badge tone="gold">{t('tapeChart.vipGuest')}</Badge> : null}
        {reservation.isGroup ? <Badge tone="info">{reservation.groupName}</Badge> : null}
        {reservation.externalRef ? (
          <Badge tone="neutral">{t('detail.channelRef', { ref: reservation.externalRef })}</Badge>
        ) : null}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat label={t('detail.grandTotal')} value={formatMoney(reservation.grandTotal)} tone="brand" />
        <MiniStat label={t('detail.collected')} value={formatMoney(reservation.paidTotal)} tone="success" />
        <MiniStat
          label={t('detail.remainingBalance')}
          value={formatMoney(reservation.balance)}
          tone={reservation.balance > 0 ? 'danger' : 'success'}
        />
        <MiniStat
          label={t('detail.averageNightly')}
          value={formatMoney(reservation.roomsTotal / Math.max(1, reservation.nights))}
          tone="info"
        />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'summary', label: t('detail.tabs.summary') },
          { value: 'folio', label: t('detail.tabs.folio'), count: folio?.items.length ?? 0 },
          { value: 'history', label: t('detail.tabs.history') },
        ]}
      />

      {tab === 'summary' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader title={t('detail.stayDetails')} icon={<BedDouble className="size-4.5" />} />
            <div className="p-5">
              <DataList
                columns={3}
                items={[
                  { label: t('columns.roomType'), value: stay.roomTypeName },
                  { label: t('detail.roomNumber'), value: stay.roomNumber ?? t('detail.unassigned') },
                  { label: t('detail.board'), value: L.boardType.label(stay.boardType) },
                  { label: t('detail.ratePlan'), value: stay.ratePlanName },
                  { label: t('columns.checkIn'), value: formatDate(stay.checkIn) },
                  { label: t('columns.checkOut'), value: formatDate(stay.checkOut) },
                  {
                    label: t('columns.nights'),
                    value: `${stay.nights} ${t('common:units.night', { count: stay.nights })}`,
                  },
                  {
                    label: t('detail.occupancy'),
                    value: `${stay.adults} ${t('common:units.adult', { count: stay.adults })}${
                      stay.children ? `, ${stay.children} ${t('common:units.child', { count: stay.children })}` : ''
                    }`,
                  },
                  { label: t('detail.arrivalTime'), value: reservation.arrivalTime ?? t('detail.notSpecified') },
                  { label: t('detail.checkedInAt'), value: stay.checkedInAt ? formatDateTime(stay.checkedInAt) : '-' },
                  {
                    label: t('detail.checkedOutAt'),
                    value: stay.checkedOutAt ? formatDateTime(stay.checkedOutAt) : '-',
                  },
                  { label: t('detail.createdAt'), value: formatDateTime(reservation.createdAt) },
                ]}
              />

              <div className="mt-6">
                <p className="mb-2 text-sm font-medium text-ink">{t('detail.nightlyBreakdown')}</p>
                <div className="overflow-hidden rounded-lg border border-line">
                  <table className="w-full text-sm">
                    <tbody>
                      {stay.nightlyRates.map((rate) => (
                        <tr key={rate.date} className="border-b border-line last:border-0">
                          <td className="px-4 py-2 text-ink">{formatDate(rate.date, 'dd MMMM yyyy EEEE')}</td>
                          <td className="px-4 py-2 text-right tabular text-ink">{formatMoney(rate.price)}</td>
                        </tr>
                      ))}
                      <tr className="bg-surface-2 font-medium">
                        <td className="px-4 py-2 text-ink">{t('detail.roomTotal')}</td>
                        <td className="px-4 py-2 text-right tabular text-ink">{formatMoney(stay.roomTotal)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {reservation.specialRequests ? (
                <div className="mt-5 rounded-lg border border-gold/30 bg-gold-soft px-4 py-3 text-sm text-gold-ink">
                  <p className="font-medium">{t('detail.specialRequests')}</p>
                  <p className="mt-1">{reservation.specialRequests}</p>
                </div>
              ) : null}

              {reservation.internalNotes ? (
                <div className="mt-3 rounded-lg border border-line bg-surface-2 px-4 py-3 text-sm text-ink-muted">
                  <p className="font-medium text-ink">{t('detail.internalNote')}</p>
                  <p className="mt-1">{reservation.internalNotes}</p>
                </div>
              ) : null}

              {reservation.status === 'cancelled' ? (
                <div className="mt-3 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger-ink">
                  <p className="font-medium">{t('detail.cancellationInfo')}</p>
                  <p className="mt-1">{reservation.cancellationReason}</p>
                  <p className="mt-1">
                    {formatDateTime(reservation.cancelledAt)} ·{' '}
                    {t('detail.cancellationFee', { amount: formatMoney(reservation.cancellationFee ?? 0) })}
                  </p>
                </div>
              ) : null}
            </div>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader title={t('common:fields.guest')} icon={<UserRound className="size-4.5" />} />
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={reservation.primaryGuest.fullName} size="lg" />
                  <div className="min-w-0">
                    <Link
                      to={`/guests/${reservation.primaryGuestId}`}
                      className="font-medium text-ink hover:text-brand"
                    >
                      {reservation.primaryGuest.fullName}
                    </Link>
                    <p className="text-sm text-ink-muted">{reservation.primaryGuest.nationality}</p>
                    <Badge tone="brand" size="sm" className="mt-1">
                      {L.loyaltyTier.label(reservation.primaryGuest.loyaltyTier)}
                    </Badge>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <a
                    href={`mailto:${reservation.primaryGuest.email}`}
                    className="flex items-center gap-2 text-ink-muted hover:text-brand"
                  >
                    <Mail className="size-4" />
                    <span className="truncate">{reservation.primaryGuest.email}</span>
                  </a>
                  <a
                    href={`tel:${reservation.primaryGuest.phone}`}
                    className="flex items-center gap-2 text-ink-muted hover:text-brand"
                  >
                    <Phone className="size-4" />
                    {reservation.primaryGuest.phone}
                  </a>
                </div>
                {reservation.companyName ? (
                  <div className="mt-4 rounded-lg bg-surface-2 p-3">
                    <p className="text-xs uppercase tracking-wide text-ink-subtle">{t('detail.companyAgency')}</p>
                    <p className="mt-0.5 text-sm font-medium text-ink">{reservation.companyName}</p>
                  </div>
                ) : null}
              </div>
            </Card>

            <Card>
              <CardHeader title={t('columns.payment')} icon={<CreditCard className="size-4.5" />} />
              <div className="space-y-2 p-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('detail.roomCharge')}</span>
                  <span className="tabular text-ink">{formatMoney(reservation.roomsTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('detail.extras')}</span>
                  <span className="tabular text-ink">{formatMoney(reservation.extrasTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('detail.taxes')}</span>
                  <span className="tabular text-ink">{formatMoney(reservation.taxTotal)}</span>
                </div>
                <div className="flex justify-between border-t border-line pt-2 font-semibold">
                  <span className="text-ink">{t('detail.grandTotal')}</span>
                  <span className="tabular text-ink">{formatMoney(reservation.grandTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('detail.collected')}</span>
                  <span className="tabular text-success">{formatMoney(reservation.paidTotal)}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-ink">{t('common:fields.balance')}</span>
                  <span className={reservation.balance > 0 ? 'tabular text-danger' : 'tabular text-success'}>
                    {formatMoney(reservation.balance)}
                  </span>
                </div>
                <Link
                  to="/billing/folios"
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-line py-2 text-sm text-ink hover:bg-surface-2"
                >
                  <Receipt className="size-4" />
                  {t('detail.goToFolio')}
                </Link>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === 'folio' ? (
        <Card className="overflow-hidden">
          <CardHeader
            title={t('detail.guestFolio')}
            description={folio ? `${folio.code} · ${t('detail.itemCount', { count: folio.items.length })}` : undefined}
            icon={<Receipt className="size-4.5" />}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-2">
                <tr>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                    {t('common:fields.date')}
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                    {t('common:fields.description')}
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                    {t('common:fields.category')}
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                    {t('common:fields.quantity')}
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                    {t('detail.unitPrice')}
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                    {t('detail.vat')}
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                    {t('common:fields.amount')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {(folio?.items ?? []).map((item) => (
                  <tr key={item.id} className={item.voided ? 'opacity-50 line-through' : ''}>
                    <td className="border-t border-line px-4 py-2.5 text-ink-muted">
                      {formatDate(item.date, 'dd MMM')}
                    </td>
                    <td className="border-t border-line px-4 py-2.5 text-ink">{item.description}</td>
                    <td className="border-t border-line px-4 py-2.5">
                      <Badge tone={L.folioCategory.tone(item.category)} size="sm">
                        {L.folioCategory.label(item.category)}
                      </Badge>
                    </td>
                    <td className="border-t border-line px-4 py-2.5 text-right tabular text-ink">{item.quantity}</td>
                    <td className="border-t border-line px-4 py-2.5 text-right tabular text-ink">
                      {formatMoney(item.unitPrice)}
                    </td>
                    <td className="border-t border-line px-4 py-2.5 text-right tabular text-ink-muted">
                      {item.taxRate}%
                    </td>
                    <td className="border-t border-line px-4 py-2.5 text-right tabular font-medium text-ink">
                      {formatMoney(item.total)}
                    </td>
                  </tr>
                ))}
                {folio ? (
                  <tr className="bg-surface-2 font-semibold">
                    <td colSpan={6} className="border-t-2 border-line px-4 py-3 text-right text-ink">
                      {t('common:fields.balance')}
                    </td>
                    <td className="border-t-2 border-line px-4 py-3 text-right tabular text-ink">
                      {formatMoney(folio.balance)}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {tab === 'history' ? (
        <Card>
          <CardHeader title={t('detail.historyTitle')} description={t('detail.historyDescription')} />
          <ol className="p-5">
            {[
              { label: t('detail.events.created'), at: reservation.createdAt, tone: 'brand' as const },
              ...(stay.checkedInAt
                ? [{ label: t('detail.events.checkedIn'), at: stay.checkedInAt, tone: 'success' as const }]
                : []),
              ...(stay.checkedOutAt
                ? [{ label: t('detail.events.checkedOut'), at: stay.checkedOutAt, tone: 'neutral' as const }]
                : []),
              ...(reservation.cancelledAt
                ? [{ label: t('detail.events.cancelled'), at: reservation.cancelledAt, tone: 'danger' as const }]
                : []),
              { label: t('detail.events.updated'), at: reservation.updatedAt, tone: 'neutral' as const },
            ]
              .sort((a, b) => a.at.localeCompare(b.at))
              .map((event, index) => (
                <li key={index} className="relative flex gap-4 pb-6 last:pb-0">
                  <span className="relative flex flex-col items-center">
                    <span className="size-2.5 rounded-full bg-brand" />
                    <span className="mt-1 w-px flex-1 bg-line" />
                  </span>
                  <div className="-mt-1">
                    <p className="text-sm font-medium text-ink">{event.label}</p>
                    <p className="text-xs text-ink-subtle">{formatDateTime(event.at)}</p>
                  </div>
                </li>
              ))}
          </ol>
        </Card>
      ) : null}

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={() => cancelMutation.mutate()}
        loading={cancelMutation.isPending}
        title={t('detail.cancelReservation')}
        confirmLabel={t('detail.cancelReservation')}
        message={
          <>
            <p>{t('detail.cancelWarning')}</p>
            <Field className="mt-4" label={t('detail.cancelReason')}>
              <Textarea value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} />
            </Field>
          </>
        }
      />
    </>
  );
}
