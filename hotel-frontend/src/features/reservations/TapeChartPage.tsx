import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight, Crown } from 'lucide-react';
import type { TapeChartBar } from '@/types';
import { reservationsApi } from '@/api/services/reservations.service';
import { dayIso } from '@/lib/dates';
import { roomsQuery } from '@/api/queries';
import { formatMoney, formatPercent, formatWeekday } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { Badge, Card, PageHeader, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/form';

const DAY_WIDTH = 46;
const ROOM_COL = 150;

const BAR_STYLE: Record<string, string> = {
  confirmed: 'bg-info text-white',
  checked_in: 'bg-brand text-white',
  checked_out: 'bg-surface-3 text-ink-muted',
  option: 'bg-warning text-white',
};

export default function TapeChartPage() {
  const { t } = useTranslation(['reservations', 'common']);
  const L = useLabels();
  const navigate = useNavigate();
  const [startOffset, setStartOffset] = useState(-2);
  const [days, setDays] = useState(21);

  const from = dayIso(startOffset);
  const { data: rooms, isLoading: roomsLoading } = useQuery(roomsQuery);
  const { data: chart, isLoading } = useQuery({
    queryKey: ['tapeChart', from, days],
    queryFn: () => reservationsApi.tapeChart(from, days),
  });
  const { data: availability } = useQuery({
    queryKey: ['availability', from, days],
    queryFn: () => reservationsApi.availability(from, days),
  });

  const dayList = useMemo(
    () => Array.from({ length: days }, (_, index) => addDays(parseISO(from), index)),
    [from, days],
  );

  const barsByRoom = useMemo(() => {
    const map = new Map<string, TapeChartBar[]>();
    (chart?.bars ?? []).forEach((bar) => {
      const list = map.get(bar.roomId) ?? [];
      list.push(bar);
      map.set(bar.roomId, list);
    });
    return map;
  }, [chart]);

  const occupancyByDay = useMemo(() => {
    const map = new Map<string, { available: number; total: number }>();
    (availability ?? []).forEach((row) => {
      const entry = map.get(row.date) ?? { available: 0, total: 0 };
      entry.available += row.available;
      entry.total += row.totalRooms - row.outOfOrder;
      map.set(row.date, entry);
    });
    return map;
  }, [availability]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof rooms>();
    (rooms ?? []).forEach((room) => {
      const list = map.get(room.roomTypeName) ?? [];
      list.push(room);
      map.set(room.roomTypeName, list);
    });
    return [...map.entries()];
  }, [rooms]);

  const totalWidth = days * DAY_WIDTH;

  return (
    <>
      <PageHeader
        title={t('tapeChart.title')}
        description={t('tapeChart.description')}
        actions={
          <div className="flex items-center gap-2">
            <SegmentedControl
              value={String(days)}
              onChange={(value) => setDays(Number(value))}
              options={[
                { value: '14', label: t('tapeChart.dayCount', { count: 14 }) },
                { value: '21', label: t('tapeChart.dayCount', { count: 21 }) },
                { value: '30', label: t('tapeChart.dayCount', { count: 30 }) },
              ]}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStartOffset((value) => value - 7)}
              icon={<ChevronLeft className="size-4" />}
            >
              {t('common:actions.previous')}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setStartOffset(-2)}>
              {t('tapeChart.today')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStartOffset((value) => value + 7)}
              iconRight={<ChevronRight className="size-4" />}
            >
              {t('common:actions.next')}
            </Button>
          </div>
        }
      />

      <Card className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 p-4">
        {(['confirmed', 'checked_in', 'checked_out', 'option'] as const).map((status) => (
          <span key={status} className="inline-flex items-center gap-2 text-xs text-ink-muted">
            <span className={cn('h-3 w-6 rounded', BAR_STYLE[status])} />
            {L.reservationStatus.label(status)}
          </span>
        ))}
        <span className="inline-flex items-center gap-2 text-xs text-ink-muted">
          <Crown className="size-3.5 text-gold" />
          {t('tapeChart.vipGuest')}
        </span>
      </Card>

      <Card className="overflow-hidden">
        {isLoading || roomsLoading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 12 }, (_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div style={{ minWidth: ROOM_COL + totalWidth }}>
              <div className="sticky top-0 z-20 flex border-b border-line bg-surface">
                <div
                  className="sticky left-0 z-30 shrink-0 border-r border-line bg-surface px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-subtle"
                  style={{ width: ROOM_COL }}
                >
                  {t('common:fields.room')}
                </div>
                {dayList.map((date) => {
                  const iso = format(date, 'yyyy-MM-dd');
                  const isToday = differenceInCalendarDays(date, new Date()) === 0;
                  const isWeekend = [0, 6].includes(date.getDay());
                  const occ = occupancyByDay.get(iso);
                  const rate = occ && occ.total ? ((occ.total - occ.available) / occ.total) * 100 : 0;
                  return (
                    <div
                      key={iso}
                      className={cn(
                        'shrink-0 border-r border-line px-1 py-1.5 text-center',
                        isWeekend && 'bg-surface-2/60',
                        isToday && 'bg-brand-soft',
                      )}
                      style={{ width: DAY_WIDTH }}
                    >
                      <p
                        className={cn(
                          'text-[10px] uppercase',
                          isToday ? 'text-brand-ink font-semibold' : 'text-ink-subtle',
                        )}
                      >
                        {formatWeekday(date)}
                      </p>
                      <p className={cn('text-sm font-semibold tabular', isToday ? 'text-brand-ink' : 'text-ink')}>
                        {format(date, 'd')}
                      </p>
                      <p
                        className={cn(
                          'text-[9px] tabular',
                          rate >= 90 ? 'text-danger' : rate >= 70 ? 'text-warning' : 'text-ink-subtle',
                        )}
                      >
                        {formatPercent(rate, 0)}
                      </p>
                    </div>
                  );
                })}
              </div>

              {grouped.map(([typeName, typeRooms]) => (
                <div key={typeName}>
                  <div className="sticky left-0 flex items-center gap-2 border-b border-line bg-surface-2 px-3 py-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{typeName}</span>
                    <span className="text-[11px] text-ink-subtle tabular">
                      {typeRooms?.length} {t('common:units.room', { count: typeRooms?.length ?? 0 })}
                    </span>
                  </div>
                  {(typeRooms ?? []).map((room) => {
                    const bars = barsByRoom.get(room.id) ?? [];
                    return (
                      <div key={room.id} className="flex border-b border-line last:border-0">
                        <div
                          className="sticky left-0 z-10 flex shrink-0 items-center gap-2 border-r border-line bg-surface px-3 py-2"
                          style={{ width: ROOM_COL }}
                        >
                          <span className="text-sm font-medium text-ink tabular">{room.number}</span>
                          {room.status === 'out_of_order' ? (
                            <Badge tone="danger" size="sm">
                              {L.roomStatus.label('out_of_order')}
                            </Badge>
                          ) : null}
                        </div>

                        <div className="relative shrink-0" style={{ width: totalWidth, height: 40 }}>
                          <div className="absolute inset-0 flex">
                            {dayList.map((date) => (
                              <div
                                key={date.toISOString()}
                                className={cn(
                                  'shrink-0 border-r border-line/70',
                                  [0, 6].includes(date.getDay()) && 'bg-surface-2/40',
                                )}
                                style={{ width: DAY_WIDTH }}
                              />
                            ))}
                          </div>

                          {bars.map((bar) => {
                            const startIndex = differenceInCalendarDays(parseISO(bar.checkIn), parseISO(from));
                            const endIndex = differenceInCalendarDays(parseISO(bar.checkOut), parseISO(from));
                            const clippedStart = Math.max(0, startIndex);
                            const clippedEnd = Math.min(days, endIndex);
                            if (clippedEnd <= clippedStart) return null;
                            const left = clippedStart * DAY_WIDTH + (startIndex >= 0 ? DAY_WIDTH / 2 : 0);
                            const width =
                              (clippedEnd - clippedStart) * DAY_WIDTH -
                              (startIndex >= 0 ? DAY_WIDTH / 2 : 0) -
                              (endIndex <= days ? DAY_WIDTH / 2 : 0);

                            return (
                              <button
                                key={bar.stayId}
                                type="button"
                                onClick={() => navigate(`/reservations/${bar.reservationId}`)}
                                title={`${bar.guestName} · ${bar.reservationCode} · ${t('balanceDue', { amount: formatMoney(bar.balance) })}`}
                                className={cn(
                                  'absolute top-1.5 flex h-7 items-center gap-1 overflow-hidden rounded-md px-2 text-xs font-medium shadow-soft transition-transform hover:z-10 hover:scale-[1.02]',
                                  BAR_STYLE[bar.status] ?? 'bg-surface-3 text-ink',
                                )}
                                style={{ left, width: Math.max(width, 26) }}
                              >
                                {bar.vip ? <Crown className="size-3 shrink-0" /> : null}
                                <span className="truncate">{bar.guestName}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
