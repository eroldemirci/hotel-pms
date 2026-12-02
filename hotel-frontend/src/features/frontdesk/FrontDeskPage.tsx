import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, DoorOpen, LogIn, LogOut, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import type { Reservation } from '@/types';
import { frontDeskApi } from '@/api/services/frontdesk.service';
import { invalidateBookingData, roomsQuery } from '@/api/queries';
import { formatDate, formatMoney, lower } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { translateError } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { Badge, Card, DataList, EmptyState, PageHeader } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Tabs, Modal } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Textarea } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

type TabKey = 'arrivals' | 'departures' | 'inhouse';

function GuestCell({ reservation }: { reservation: Reservation }) {
  const { t } = useTranslation('frontdesk');
  const L = useLabels();
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <Link to={`/reservations/${reservation.id}`} className="truncate font-medium text-ink hover:text-brand">
          {reservation.primaryGuest.fullName}
        </Link>
        {reservation.primaryGuest.vip ? (
          <Badge tone="gold" size="sm">
            VIP
          </Badge>
        ) : null}
        {reservation.isGroup ? (
          <Badge tone="info" size="sm">
            {t('group')}
          </Badge>
        ) : null}
      </div>
      <p className="truncate text-xs text-ink-subtle">
        {reservation.code} · {L.bookingSource.label(reservation.source)}
      </p>
    </div>
  );
}

function CheckInModal({ reservation, onClose }: { reservation: Reservation | null; onClose: () => void }) {
  const { t } = useTranslation(['frontdesk', 'common', 'reservations']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [note, setNote] = useState('');
  const { data: rooms } = useQuery(roomsQuery);

  const stay = reservation?.roomStays[0];

  const candidates = useMemo(() => {
    if (!rooms || !stay) return [];
    return rooms
      .filter((room) => room.roomTypeId === stay.roomTypeId && !room.currentStayId && room.status !== 'out_of_order')
      .sort((a, b) => Number(a.status !== 'vacant_clean') - Number(b.status !== 'vacant_clean'));
  }, [rooms, stay]);

  const mutation = useMutation({
    mutationFn: () => frontDeskApi.checkIn(stay!.id, { roomId: selectedRoomId, note }),
    onSuccess: () => {
      toast.success(t('checkIn.success'));
      void invalidateBookingData(queryClient);
      onClose();
      setSelectedRoomId('');
      setNote('');
    },
    onError: (error) => toast.error(translateError(error, t('checkIn.failed'))),
  });

  if (!reservation || !stay) return null;

  return (
    <Modal
      open
      onClose={onClose}
      title={t('checkIn.title')}
      description={`${reservation.primaryGuest.fullName} · ${reservation.code}`}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button
            icon={<LogIn className="size-4" />}
            loading={mutation.isPending}
            disabled={!selectedRoomId}
            onClick={() => mutation.mutate()}
          >
            {t('checkIn.complete')}
          </Button>
        </>
      }
    >
      <DataList
        columns={3}
        items={[
          { label: t('reservations:columns.roomType'), value: stay.roomTypeName },
          { label: t('reservations:detail.board'), value: L.boardType.label(stay.boardType) },
          {
            label: t('reservations:columns.stay'),
            value: `${formatDate(stay.checkIn)} - ${formatDate(stay.checkOut)} (${stay.nights} ${t('common:units.night', { count: stay.nights })})`,
          },
          {
            label: t('reservations:detail.occupancy'),
            value: `${stay.adults} ${t('common:units.adult', { count: stay.adults })}${
              stay.children ? `, ${stay.children} ${t('common:units.child', { count: stay.children })}` : ''
            }`,
          },
          { label: t('reservations:detail.grandTotal'), value: formatMoney(reservation.grandTotal) },
          {
            label: t('common:fields.balance'),
            value: (
              <span className={reservation.balance > 0 ? 'text-danger font-medium' : ''}>
                {formatMoney(reservation.balance)}
              </span>
            ),
          },
        ]}
      />

      {reservation.specialRequests ? (
        <div className="mt-4 rounded-lg border border-gold/30 bg-gold-soft px-3 py-2 text-sm text-gold-ink">
          <span className="font-medium">{t('reservations:detail.specialRequests')}: </span>
          {reservation.specialRequests}
        </div>
      ) : null}

      <div className="mt-5">
        <p className="mb-2 text-sm font-medium text-ink">{t('checkIn.roomSelection')}</p>
        {candidates.length === 0 ? (
          <EmptyState title={t('checkIn.noRoomTitle')} description={t('checkIn.noRoomDescription')} />
        ) : (
          <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4">
            {candidates.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => setSelectedRoomId(room.id)}
                className={cn(
                  'rounded-lg border px-3 py-2.5 text-left transition-colors',
                  selectedRoomId === room.id ? 'border-brand bg-brand-soft' : 'border-line hover:border-line-strong',
                )}
              >
                <p className="text-sm font-semibold text-ink tabular">{room.number}</p>
                <p className="mt-0.5 text-[11px] text-ink-subtle">{t('floor', { floor: room.floor })}</p>
                <Badge tone={L.roomStatus.tone(room.status)} size="sm" className="mt-1.5">
                  {L.roomStatus.label(room.status)}
                </Badge>
              </button>
            ))}
          </div>
        )}
      </div>

      <Field className="mt-4" label={t('checkIn.note')}>
        <Textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={t('checkIn.notePlaceholder')}
        />
      </Field>
    </Modal>
  );
}

function CheckOutModal({ reservation, onClose }: { reservation: Reservation | null; onClose: () => void }) {
  const { t } = useTranslation(['frontdesk', 'common', 'reservations']);
  const queryClient = useQueryClient();
  const stay = reservation?.roomStays[0];

  const mutation = useMutation({
    mutationFn: (settle: boolean) => frontDeskApi.checkOut(stay!.id, { settleBalance: settle }),
    onSuccess: () => {
      toast.success(t('checkOut.success'));
      void invalidateBookingData(queryClient);
      onClose();
    },
    onError: (error) => toast.error(translateError(error, t('checkOut.failed'))),
  });

  if (!reservation || !stay) return null;
  const hasBalance = reservation.balance > 0;

  return (
    <Modal
      open
      onClose={onClose}
      title={t('checkOut.title')}
      description={`${t('common:fields.room')} ${stay.roomNumber} · ${reservation.primaryGuest.fullName}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button
            icon={<LogOut className="size-4" />}
            loading={mutation.isPending}
            onClick={() => mutation.mutate(true)}
          >
            {hasBalance ? t('checkOut.settleAndComplete') : t('checkOut.complete')}
          </Button>
        </>
      }
    >
      <DataList
        items={[
          {
            label: t('reservations:columns.stay'),
            value: `${formatDate(stay.checkIn)} - ${formatDate(stay.checkOut)}`,
          },
          { label: t('checkOut.totalSpend'), value: formatMoney(reservation.grandTotal) },
          { label: t('reservations:detail.collected'), value: formatMoney(reservation.paidTotal) },
          {
            label: t('reservations:detail.remainingBalance'),
            value: (
              <span className={hasBalance ? 'font-semibold text-danger' : 'text-success'}>
                {formatMoney(reservation.balance)}
              </span>
            ),
          },
        ]}
      />
      {hasBalance ? (
        <div className="mt-4 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2.5 text-sm text-warning-ink">
          {t('checkOut.balanceWarning')}
        </div>
      ) : null}
      <div className="mt-4">
        <Link
          to={`/billing/folios?folio=${reservation.folioId}`}
          className="inline-flex items-center gap-1.5 text-sm text-brand hover:underline"
        >
          <Wallet className="size-4" />
          {t('checkOut.openFolio')}
        </Link>
      </div>
    </Modal>
  );
}

export default function FrontDeskPage() {
  const { t } = useTranslation(['frontdesk', 'common', 'reservations']);
  const L = useLabels();
  const [tab, setTab] = useState<TabKey>('arrivals');
  const [search, setSearch] = useState('');
  const [checkInTarget, setCheckInTarget] = useState<Reservation | null>(null);
  const [checkOutTarget, setCheckOutTarget] = useState<Reservation | null>(null);

  const arrivals = useQuery({ queryKey: ['frontdesk', 'arrivals'], queryFn: () => frontDeskApi.arrivals() });
  const departures = useQuery({ queryKey: ['frontdesk', 'departures'], queryFn: () => frontDeskApi.departures() });
  const inHouse = useQuery({ queryKey: ['frontdesk', 'inhouse'], queryFn: frontDeskApi.inHouse });

  const active = tab === 'arrivals' ? arrivals : tab === 'departures' ? departures : inHouse;
  const rows = (active.data ?? []).filter((reservation) => {
    if (!search.trim()) return true;
    const q = lower(search);
    return lower(
      `${reservation.primaryGuest.fullName} ${reservation.code} ${reservation.roomStays[0].roomNumber ?? ''}`,
    ).includes(q);
  });

  const baseColumns: Column<Reservation>[] = [
    {
      key: 'room',
      header: t('common:fields.room'),
      width: '86px',
      cell: (row) => (
        <span className="inline-flex h-8 min-w-11 items-center justify-center rounded-lg bg-surface-2 px-2 text-sm font-semibold text-ink tabular">
          {row.roomStays[0].roomNumber ?? '—'}
        </span>
      ),
    },
    { key: 'guest', header: t('common:fields.guest'), cell: (row) => <GuestCell reservation={row} /> },
    {
      key: 'roomType',
      header: t('reservations:columns.roomType'),
      hideBelow: 'lg',
      cell: (row) => (
        <div>
          <p className="text-sm text-ink">{row.roomStays[0].roomTypeName}</p>
          <p className="text-xs text-ink-subtle">{L.boardType.label(row.roomStays[0].boardType)}</p>
        </div>
      ),
    },
    {
      key: 'stay',
      header: t('reservations:columns.stay'),
      hideBelow: 'md',
      cell: (row) => (
        <div>
          <p className="text-sm text-ink tabular">
            {formatDate(row.checkIn, 'dd MMM')} - {formatDate(row.checkOut, 'dd MMM')}
          </p>
          <p className="text-xs text-ink-subtle">
            {row.nights} {t('common:units.night', { count: row.nights })} ·{' '}
            {t('guestCount', { count: row.adults + row.children })}
          </p>
        </div>
      ),
    },
    {
      key: 'balance',
      header: t('common:fields.balance'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => (
        <span className={row.balance > 0 ? 'font-medium text-danger' : 'text-ink-muted'}>
          {formatMoney(row.balance)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <Badge tone={L.reservationStatus.tone(row.status)} dot>
          {L.reservationStatus.label(row.status)}
        </Badge>
      ),
    },
  ];

  const actionColumn: Column<Reservation> = {
    key: 'action',
    header: '',
    align: 'right',
    width: '150px',
    cell: (row) => {
      if (tab === 'arrivals') {
        return row.status === 'checked_in' ? (
          <span className="text-xs text-ink-subtle">{t('reservations:detail.events.checkedIn')}</span>
        ) : (
          <Button size="sm" icon={<LogIn className="size-4" />} onClick={() => setCheckInTarget(row)}>
            {t('actions.checkIn')}
          </Button>
        );
      }
      if (tab === 'departures') {
        return row.status === 'checked_out' ? (
          <span className="text-xs text-ink-subtle">{t('reservations:detail.events.checkedOut')}</span>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            icon={<LogOut className="size-4" />}
            onClick={() => setCheckOutTarget(row)}
          >
            {t('actions.checkOut')}
          </Button>
        );
      }
      return (
        <Button
          size="sm"
          variant="outline"
          icon={<ArrowLeftRight className="size-4" />}
          onClick={() => setCheckOutTarget(row)}
        >
          {t('actions.process')}
        </Button>
      );
    },
  };

  const pendingArrivals = (arrivals.data ?? []).filter((r) => r.status !== 'checked_in').length;
  const pendingDepartures = (departures.data ?? []).filter((r) => r.status !== 'checked_out').length;
  const unassigned = (arrivals.data ?? []).filter((r) => !r.roomStays[0].roomId).length;
  const withBalance = (inHouse.data ?? []).filter((r) => r.balance > 0).length;

  return (
    <>
      <PageHeader
        title={t('daily.title')}
        description={t('daily.description')}
        actions={
          <Link
            to="/reservations/new"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover"
          >
            <DoorOpen className="size-4" />
            {t('daily.walkIn')}
          </Link>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('stats.pendingArrivals')}
          value={pendingArrivals}
          tone={pendingArrivals ? 'warning' : 'success'}
          icon={<LogIn className="size-4" />}
        />
        <MiniStat
          label={t('stats.pendingDepartures')}
          value={pendingDepartures}
          tone={pendingDepartures ? 'warning' : 'success'}
          icon={<LogOut className="size-4" />}
        />
        <MiniStat
          label={t('stats.unassigned')}
          value={unassigned}
          tone={unassigned ? 'danger' : 'success'}
          icon={<DoorOpen className="size-4" />}
        />
        <MiniStat
          label={t('stats.withBalance')}
          value={withBalance}
          tone={withBalance ? 'warning' : 'success'}
          icon={<Wallet className="size-4" />}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 px-4 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            className="border-0"
            items={[
              { value: 'arrivals', label: t('tabs.arrivals'), count: arrivals.data?.length ?? 0 },
              { value: 'departures', label: t('tabs.departures'), count: departures.data?.length ?? 0 },
              { value: 'inhouse', label: t('tabs.inHouse'), count: inHouse.data?.length ?? 0 },
            ]}
          />
          <SearchInput
            className="sm:w-72"
            placeholder={t('daily.searchPlaceholder')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <DataTable
          columns={[...baseColumns, actionColumn]}
          rows={rows}
          loading={active.isLoading}
          rowKey={(row) => row.id}
          emptyDescription={t('daily.emptyDescription')}
        />
      </Card>

      <CheckInModal reservation={checkInTarget} onClose={() => setCheckInTarget(null)} />
      <CheckOutModal reservation={checkOutTarget} onClose={() => setCheckOutTarget(null)} />
    </>
  );
}
