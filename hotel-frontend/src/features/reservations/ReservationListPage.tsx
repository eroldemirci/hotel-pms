import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Download, Plus, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import type { BookingSource, Reservation, ReservationStatus } from '@/types';
import { reservationsApi } from '@/api/services/reservations.service';
import { dayIso } from '@/lib/dates';
import { roomTypesQuery } from '@/api/queries';
import { formatDate, formatMoney } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { downloadBlob, toCsv } from '@/lib/utils';
import { Badge, Card, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Select } from '@/components/ui/form';

export default function ReservationListPage() {
  const { t } = useTranslation(['reservations', 'common']);
  const L = useLabels();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ReservationStatus | 'all'>('all');
  const [source, setSource] = useState<BookingSource | 'all'>('all');
  const [roomTypeId, setRoomTypeId] = useState('');
  const [dateFrom, setDateFrom] = useState(dayIso(-7));
  const [dateTo, setDateTo] = useState(dayIso(30));
  const [showFilters, setShowFilters] = useState(false);

  const { data: roomTypes } = useQuery(roomTypesQuery);

  const statusFilters = [{ value: 'all', label: t('filters.allStatuses') }, ...L.reservationStatus.options];
  const sourceFilters = [{ value: 'all', label: t('filters.allChannels') }, ...L.bookingSource.options];

  const params = {
    page,
    pageSize: 20,
    search,
    status: status === 'all' ? undefined : [status],
    source: source === 'all' ? undefined : [source],
    roomTypeId: roomTypeId || undefined,
    dateField: 'stay' as const,
    dateFrom,
    dateTo,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['reservations', params],
    queryFn: () => reservationsApi.list(params),
  });

  const columns: Column<Reservation>[] = [
    {
      key: 'code',
      header: t('columns.reservation'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.code}</p>
          <p className="text-xs text-ink-subtle">{t('createdOn', { date: formatDate(row.createdAt, 'dd MMM') })}</p>
        </div>
      ),
    },
    {
      key: 'guest',
      header: t('common:fields.guest'),
      cell: (row) => (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium text-ink">{row.primaryGuest.fullName}</span>
            {row.primaryGuest.vip ? (
              <Badge tone="gold" size="sm">
                VIP
              </Badge>
            ) : null}
          </div>
          <p className="truncate text-xs text-ink-subtle">{row.companyName ?? row.primaryGuest.email}</p>
        </div>
      ),
    },
    {
      key: 'stay',
      header: t('columns.stay'),
      hideBelow: 'md',
      cell: (row) => (
        <div>
          <p className="text-sm text-ink tabular">
            {formatDate(row.checkIn, 'dd MMM')} - {formatDate(row.checkOut, 'dd MMM')}
          </p>
          <p className="text-xs text-ink-subtle">
            {row.nights} {t('common:units.night', { count: row.nights })} · {row.roomStays[0].roomTypeName}
          </p>
        </div>
      ),
    },
    {
      key: 'room',
      header: t('common:fields.room'),
      align: 'center',
      hideBelow: 'lg',
      width: '80px',
      cell: (row) => <span className="tabular text-ink">{row.roomStays[0].roomNumber ?? '—'}</span>,
    },
    {
      key: 'source',
      header: t('columns.channel'),
      hideBelow: 'xl',
      cell: (row) => <Badge tone={L.bookingSource.tone(row.source)}>{L.bookingSource.label(row.source)}</Badge>,
    },
    {
      key: 'payment',
      header: t('columns.payment'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-xs text-ink-muted">{L.paymentType.label(row.paymentType)}</span>,
    },
    {
      key: 'total',
      header: t('common:fields.amount'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{formatMoney(row.grandTotal)}</p>
          {row.balance > 0 ? (
            <p className="text-xs text-danger">{t('balanceDue', { amount: formatMoney(row.balance) })}</p>
          ) : null}
        </div>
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

  const exportCsv = () => {
    const rows = (data?.items ?? []).map((row) => ({
      [t('common:fields.code')]: row.code,
      [t('common:fields.guest')]: row.primaryGuest.fullName,
      [t('columns.checkIn')]: row.checkIn,
      [t('columns.checkOut')]: row.checkOut,
      [t('columns.nights')]: row.nights,
      [t('common:fields.room')]: row.roomStays[0].roomNumber ?? '',
      [t('columns.roomType')]: row.roomStays[0].roomTypeName,
      [t('columns.channel')]: L.bookingSource.label(row.source),
      [t('common:fields.status')]: L.reservationStatus.label(row.status),
      [t('common:fields.amount')]: row.grandTotal,
      [t('common:fields.balance')]: row.balance,
    }));
    downloadBlob(`${t('exportFileName')}-${dayIso(0)}.csv`, toCsv(rows));
    toast.success(t('exportSuccess'));
  };

  return (
    <>
      <PageHeader
        title={t('list.title')}
        description={t('list.description')}
        actions={
          <>
            <Button
              variant="outline"
              icon={<SlidersHorizontal className="size-4" />}
              onClick={() => setShowFilters((value) => !value)}
            >
              {t('common:actions.filter')}
            </Button>
            <Button variant="outline" icon={<Download className="size-4" />} onClick={exportCsv}>
              {t('common:actions.export')}
            </Button>
            <Link
              to="/reservations/new"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover"
            >
              <Plus className="size-4" />
              {t('newReservation')}
            </Link>
          </>
        }
      />

      <Card className="overflow-hidden">
        <div className="border-b border-line p-4">
          <SearchInput
            placeholder={t('list.searchPlaceholder')}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />

          {showFilters ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Field label={t('common:fields.status')}>
                <Select
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value as ReservationStatus | 'all');
                    setPage(1);
                  }}
                  options={statusFilters}
                />
              </Field>
              <Field label={t('columns.channel')}>
                <Select
                  value={source}
                  onChange={(event) => {
                    setSource(event.target.value as BookingSource | 'all');
                    setPage(1);
                  }}
                  options={sourceFilters}
                />
              </Field>
              <Field label={t('columns.roomType')}>
                <Select
                  value={roomTypeId}
                  onChange={(event) => {
                    setRoomTypeId(event.target.value);
                    setPage(1);
                  }}
                  placeholder={t('filters.allRoomTypes')}
                  options={(roomTypes ?? []).map((type) => ({ value: type.id, label: type.name }))}
                />
              </Field>
              <Field label={t('common:fields.startDate')}>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(event) => {
                    setDateFrom(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </Field>
              <Field label={t('common:fields.endDate')}>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(event) => {
                    setDateTo(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </Field>
            </div>
          ) : null}
        </div>

        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          rowKey={(row) => row.id}
          onRowClick={(row) => navigate(`/reservations/${row.id}`)}
          emptyTitle={t('list.emptyTitle')}
          emptyDescription={t('list.emptyDescription')}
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
