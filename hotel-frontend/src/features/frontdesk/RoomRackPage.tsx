import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BedDouble, Cigarette, Accessibility, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import type { Room, RoomStatus } from '@/types';
import { ROOM_STATUSES } from '@/types';
import { frontDeskApi } from '@/api/services/frontdesk.service';
import { roomsQuery } from '@/api/queries';
import { formatDate } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, DataList, PageHeader, Skeleton } from '@/components/ui/primitives';
import { Drawer } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/form';

const STATUS_STYLE: Record<RoomStatus, string> = {
  vacant_clean: 'border-success/40 bg-success-soft text-success-ink',
  vacant_dirty: 'border-warning/40 bg-warning-soft text-warning-ink',
  occupied_clean: 'border-info/40 bg-info-soft text-info-ink',
  occupied_dirty: 'border-warning/50 bg-warning-soft text-warning-ink',
  inspected: 'border-brand/40 bg-brand-soft text-brand-ink',
  out_of_order: 'border-danger/40 bg-danger-soft text-danger-ink',
  out_of_service: 'border-line-strong bg-surface-2 text-ink-muted',
};

export default function RoomRackPage() {
  const { t } = useTranslation(['frontdesk', 'common', 'rooms']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'vacant' | 'occupied' | 'attention'>('all');
  const [selected, setSelected] = useState<Room | null>(null);

  const { data: rooms, isLoading } = useQuery(roomsQuery);

  const statusMutation = useMutation({
    mutationFn: ({ roomId, status }: { roomId: string; status: RoomStatus }) =>
      frontDeskApi.setRoomStatus(roomId, status),
    onSuccess: (room) => {
      toast.success(t('rack.statusUpdated', { room: room.number }));
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
      setSelected(room);
    },
  });

  const floors = useMemo(() => {
    const filtered = (rooms ?? []).filter((room) => {
      if (filter === 'vacant') return room.status.startsWith('vacant') || room.status === 'inspected';
      if (filter === 'occupied') return room.status.startsWith('occupied');
      if (filter === 'attention')
        return ['out_of_order', 'out_of_service', 'vacant_dirty', 'occupied_dirty'].includes(room.status);
      return true;
    });
    const map = new Map<number, Room[]>();
    filtered.forEach((room) => {
      const list = map.get(room.floor) ?? [];
      list.push(room);
      map.set(room.floor, list);
    });
    return [...map.entries()].sort((a, b) => b[0] - a[0]);
  }, [rooms, filter]);

  const counts = (rooms ?? []).reduce<Record<string, number>>((acc, room) => {
    acc[room.status] = (acc[room.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <>
      <PageHeader
        title={t('rack.title')}
        description={t('rack.description')}
        actions={
          <SegmentedControl
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: t('common:fields.all') },
              { value: 'vacant', label: t('rack.filters.vacant') },
              { value: 'occupied', label: t('rack.filters.occupied') },
              { value: 'attention', label: t('rack.filters.attention') },
            ]}
          />
        }
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {ROOM_STATUSES.map((status) => (
            <span key={status} className="inline-flex items-center gap-2 text-xs text-ink-muted">
              <span className={cn('size-3 rounded border', STATUS_STYLE[status])} />
              {L.roomStatus.label(status)}
              <span className="tabular font-medium text-ink">{counts[status] ?? 0}</span>
            </span>
          ))}
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {floors.map(([floor, floorRooms]) => (
            <Card key={floor} className="overflow-hidden">
              <CardHeader
                title={t('floor', { floor })}
                description={`${floorRooms.length} ${t('common:units.room', { count: floorRooms.length })} · ${floorRooms[0]?.block ?? ''}`}
                icon={<BedDouble className="size-4.5" />}
              />
              <div className="grid grid-cols-3 gap-2 p-4 sm:grid-cols-5 md:grid-cols-8 xl:grid-cols-12">
                {floorRooms.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelected(room)}
                    className={cn(
                      'group relative rounded-lg border px-2 py-2.5 text-left transition-transform hover:-translate-y-0.5 hover:shadow-soft',
                      STATUS_STYLE[room.status],
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <span className="text-sm font-semibold tabular">{room.number}</span>
                      <span className="flex gap-0.5 opacity-70">
                        {room.isSmoking ? <Cigarette className="size-3" /> : null}
                        {room.isAccessible ? <Accessibility className="size-3" /> : null}
                        {room.status === 'out_of_order' ? <Wrench className="size-3" /> : null}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[10px] opacity-80">
                      {room.currentGuestName ?? L.roomStatus.label(room.status)}
                    </p>
                    {room.departureDate ? (
                      <p className="mt-0.5 truncate text-[10px] opacity-70">
                        {t('rack.departureOn', { date: formatDate(room.departureDate, 'dd MMM') })}
                      </p>
                    ) : null}
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${t('common:fields.room')} ${selected.number}` : ''}
        description={selected?.roomTypeName}
        width="sm"
      >
        {selected ? (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              <Badge tone={L.roomStatus.tone(selected.status)} dot>
                {L.roomStatus.label(selected.status)}
              </Badge>
              <Badge tone={L.housekeepingStatus.tone(selected.housekeepingStatus)}>
                {L.housekeepingStatus.label(selected.housekeepingStatus)}
              </Badge>
              <Badge tone={L.roomView.tone(selected.view)}>
                {t('rooms:viewOf', { view: L.roomView.label(selected.view) })}
              </Badge>
            </div>

            <DataList
              columns={2}
              items={[
                { label: t('rack.floorBlock'), value: `${t('floor', { floor: selected.floor })} · ${selected.block}` },
                { label: t('rooms:columns.roomType'), value: selected.roomTypeName },
                { label: t('common:fields.guest'), value: selected.currentGuestName ?? t('rack.filters.vacant') },
                {
                  label: t('rack.departureDate'),
                  value: selected.departureDate ? formatDate(selected.departureDate) : '-',
                },
                {
                  label: t('rooms:smoking'),
                  value: selected.isSmoking ? t('rooms:smokingAllowed') : t('rooms:smokingNotAllowed'),
                },
                {
                  label: t('rooms:accessible'),
                  value: selected.isAccessible ? t('common:fields.yes') : t('common:fields.no'),
                },
                {
                  label: t('rack.lastCleaned'),
                  value: selected.lastCleanedAt ? formatDate(selected.lastCleanedAt, 'dd MMM HH:mm') : '-',
                },
                {
                  label: t('rooms:connectingRoom'),
                  value: selected.connectingRoomIds.length ? t('common:fields.yes') : t('common:fields.no'),
                },
              ]}
            />

            {selected.outOfOrderReason ? (
              <div className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger-ink">
                <p className="font-medium">{t('rack.outOfOrderRecord')}</p>
                <p className="mt-0.5">{selected.outOfOrderReason}</p>
                {selected.outOfOrderUntil ? (
                  <p className="mt-1 text-xs">
                    {t('rack.estimatedEnd', { date: formatDate(selected.outOfOrderUntil) })}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div>
              <p className="mb-2 text-sm font-medium text-ink">{t('rack.changeStatus')}</p>
              <div className="grid grid-cols-2 gap-2">
                {ROOM_STATUSES.map((status) => (
                  <Button
                    key={status}
                    size="sm"
                    variant={selected.status === status ? 'primary' : 'outline'}
                    loading={statusMutation.isPending && statusMutation.variables?.status === status}
                    onClick={() => statusMutation.mutate({ roomId: selected.id, status })}
                  >
                    {L.roomStatus.label(status)}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
