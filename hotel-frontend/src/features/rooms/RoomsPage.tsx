import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BedDouble, LayoutGrid, Users } from 'lucide-react';
import type { Room, RoomType } from '@/types';
import { roomTypesQuery, roomsQuery } from '@/api/queries';
import { formatMoney, formatNumber, lower } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { Badge, Card, CardHeader, PageHeader, ProgressBar, Skeleton } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Tabs } from '@/components/ui/overlay';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

export default function RoomsPage() {
  const { t } = useTranslation(['rooms', 'common', 'frontdesk']);
  const L = useLabels();
  const [tab, setTab] = useState<'rooms' | 'types'>('rooms');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [floor, setFloor] = useState('');

  const { data: rooms, isLoading } = useQuery(roomsQuery);
  const { data: types, isLoading: typesLoading } = useQuery(roomTypesQuery);

  const filtered = (rooms ?? []).filter((room) => {
    if (status && room.status !== status) return false;
    if (floor && room.floor !== Number(floor)) return false;
    if (!search.trim()) return true;
    const q = lower(search);
    return lower(`${room.number} ${room.roomTypeName} ${room.currentGuestName ?? ''}`).includes(q);
  });

  const outOfOrder = (rooms ?? []).filter((room) => room.status === 'out_of_order').length;
  const occupied = (rooms ?? []).filter((room) => room.status.startsWith('occupied')).length;
  const dirty = (rooms ?? []).filter((room) => room.housekeepingStatus === 'dirty').length;

  const roomColumns: Column<Room>[] = [
    {
      key: 'number',
      header: t('common:fields.room'),
      width: '90px',
      cell: (row) => (
        <div>
          <p className="font-semibold text-ink tabular">{row.number}</p>
          <p className="text-xs text-ink-subtle">{t('frontdesk:floor', { floor: row.floor })}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: t('columns.roomType'),
      cell: (row) => (
        <div>
          <p className="text-sm text-ink">{row.roomTypeName}</p>
          <p className="text-xs text-ink-subtle">{row.block}</p>
        </div>
      ),
    },
    {
      key: 'view',
      header: t('columns.view'),
      hideBelow: 'lg',
      cell: (row) => <Badge tone={L.roomView.tone(row.view)}>{L.roomView.label(row.view)}</Badge>,
    },
    {
      key: 'features',
      header: t('columns.features'),
      hideBelow: 'xl',
      cell: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.isSmoking ? (
            <Badge size="sm" tone="warning">
              {t('smoking')}
            </Badge>
          ) : null}
          {row.isAccessible ? (
            <Badge size="sm" tone="info">
              {t('accessible')}
            </Badge>
          ) : null}
          {row.connectingRoomIds.length ? (
            <Badge size="sm" tone="neutral">
              {t('connecting')}
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      key: 'guest',
      header: t('common:fields.guest'),
      hideBelow: 'md',
      cell: (row) => <span className="text-sm text-ink">{row.currentGuestName ?? '—'}</span>,
    },
    {
      key: 'hk',
      header: t('columns.housekeeping'),
      cell: (row) => (
        <Badge tone={L.housekeepingStatus.tone(row.housekeepingStatus)} size="sm">
          {L.housekeepingStatus.label(row.housekeepingStatus)}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <Badge tone={L.roomStatus.tone(row.status)} dot>
          {L.roomStatus.label(row.status)}
        </Badge>
      ),
    },
  ];

  const typeColumns: Column<RoomType>[] = [
    {
      key: 'name',
      header: t('columns.roomType'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-ink-subtle">{row.code}</p>
        </div>
      ),
    },
    { key: 'count', header: t('common:fields.quantity'), align: 'right', cell: (row) => formatNumber(row.roomCount) },
    { key: 'size', header: t('columns.size'), align: 'right', hideBelow: 'md', cell: (row) => `${row.sizeSqm} m²` },
    {
      key: 'occupancy',
      header: t('columns.capacity'),
      align: 'center',
      cell: (row) => (
        <span className="inline-flex items-center gap-1 text-sm text-ink">
          <Users className="size-3.5 text-ink-subtle" />
          {row.baseOccupancy} / {row.maxOccupancy}
        </span>
      ),
    },
    { key: 'price', header: t('columns.basePrice'), align: 'right', cell: (row) => formatMoney(row.basePrice) },
    {
      key: 'amenities',
      header: t('columns.amenities'),
      hideBelow: 'xl',
      cell: (row) => (
        <div className="flex max-w-xs flex-wrap gap-1">
          {row.amenities.slice(0, 4).map((amenity) => (
            <Badge key={amenity} size="sm" tone="neutral">
              {amenity}
            </Badge>
          ))}
          {row.amenities.length > 4 ? (
            <span className="text-xs text-ink-subtle">+{row.amenities.length - 4}</span>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('stats.totalRooms')}
          value={rooms?.length ?? 0}
          icon={<BedDouble className="size-4" />}
          tone="brand"
        />
        <MiniStat label={t('stats.occupied')} value={occupied} tone="info" />
        <MiniStat label={t('stats.awaitingCleaning')} value={dirty} tone={dirty > 15 ? 'warning' : 'neutral'} />
        <MiniStat label={t('stats.outOfOrder')} value={outOfOrder} tone={outOfOrder ? 'danger' : 'success'} />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 px-4 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            className="border-0"
            items={[
              { value: 'rooms', label: t('title'), count: rooms?.length ?? 0 },
              { value: 'types', label: t('roomTypes'), count: types?.length ?? 0 },
            ]}
          />
        </div>

        {tab === 'rooms' ? (
          <>
            <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-3">
              <Field label={t('common:actions.search')}>
                <SearchInput
                  placeholder={t('searchPlaceholder')}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </Field>
              <Field label={t('common:fields.status')}>
                <Select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  placeholder={t('filters.allStatuses')}
                  options={L.roomStatus.options}
                />
              </Field>
              <Field label={t('floorLabel')}>
                <Select
                  value={floor}
                  onChange={(event) => setFloor(event.target.value)}
                  placeholder={t('filters.allFloors')}
                  options={Array.from({ length: 8 }, (_, index) => ({
                    value: String(index + 1),
                    label: t('frontdesk:floor', { floor: index + 1 }),
                  }))}
                />
              </Field>
            </div>
            <DataTable columns={roomColumns} rows={filtered} loading={isLoading} rowKey={(row) => row.id} dense />
          </>
        ) : (
          <>
            <DataTable columns={typeColumns} rows={types ?? []} loading={typesLoading} rowKey={(row) => row.id} />
            <div className="border-t border-line p-5">
              <p className="mb-3 text-sm font-medium text-ink">{t('inventoryDistribution')}</p>
              {typesLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                <div className="space-y-3">
                  {(types ?? []).map((type) => (
                    <div key={type.id}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="text-ink-muted">{type.name}</span>
                        <span className="tabular text-ink">
                          {type.roomCount} {t('common:units.room', { count: type.roomCount })} ·{' '}
                          {formatMoney(type.basePrice)}
                        </span>
                      </div>
                      <ProgressBar value={(type.roomCount / Math.max(1, rooms?.length ?? 1)) * 100} tone="brand" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </Card>

      <Card className="mt-4">
        <CardHeader
          title={t('rackHint.title')}
          icon={<LayoutGrid className="size-4.5" />}
          description={t('rackHint.description')}
        />
      </Card>
    </>
  );
}
