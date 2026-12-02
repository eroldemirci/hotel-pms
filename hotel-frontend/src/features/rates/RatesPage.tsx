import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { addDays, format, parseISO } from 'date-fns';
import { CalendarCog, ChevronLeft, ChevronRight, Percent, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import type { CancellationPolicy, RatePlan } from '@/types';
import { ratesApi } from '@/api/services/catalog.service';
import { dayIso } from '@/lib/dates';
import { ratePlansQuery, roomTypesQuery } from '@/api/queries';
import { formatDayMonth, formatMoney, formatWeekday } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader, Skeleton } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Modal, Tabs } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Checkbox, Field, Input, Select } from '@/components/ui/form';

const DAYS = 28;

function BulkUpdateModal({ open, onClose, ratePlanId }: { open: boolean; onClose: () => void; ratePlanId: string }) {
  const { t } = useTranslation(['rates', 'common']);
  const queryClient = useQueryClient();
  const { data: roomTypes } = useQuery(roomTypesQuery);
  const [selected, setSelected] = useState<string[]>([]);
  const [from, setFrom] = useState(dayIso(0));
  const [to, setTo] = useState(dayIso(14));
  const [mode, setMode] = useState<'fixed' | 'percent'>('percent');
  const [price, setPrice] = useState('');
  const [percent, setPercent] = useState('10');
  const [minStay, setMinStay] = useState('');
  const [closed, setClosed] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      ratesApi.bulkUpdate({
        ratePlanId,
        roomTypeIds: selected.length ? selected : (roomTypes ?? []).map((type) => type.id),
        from,
        to,
        price: mode === 'fixed' && price ? Number(price) : undefined,
        adjustPercent: mode === 'percent' && percent ? Number(percent) : undefined,
        minStay: minStay ? Number(minStay) : undefined,
        closed,
      }),
    onSuccess: (result) => {
      toast.success(t('bulk.updated', { count: result.updated }));
      void queryClient.invalidateQueries({ queryKey: ['rateCalendar'] });
      onClose();
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('bulk.title')}
      description={t('bulk.description')}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button icon={<Wand2 className="size-4" />} loading={mutation.isPending} onClick={() => mutation.mutate()}>
            {t('common:actions.apply')}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('common:fields.startDate')}>
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label={t('common:fields.endDate')}>
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </Field>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-sm font-medium text-ink">{t('bulk.roomTypes')}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {(roomTypes ?? []).map((type) => (
            <Checkbox
              key={type.id}
              label={type.name}
              checked={selected.includes(type.id)}
              onChange={(event) =>
                setSelected((current) =>
                  event.target.checked ? [...current, type.id] : current.filter((id) => id !== type.id),
                )
              }
            />
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-subtle">{t('bulk.roomTypesHint')}</p>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label={t('bulk.mode')}>
          <Select value={mode} onChange={(event) => setMode(event.target.value as 'fixed' | 'percent')}>
            <option value="percent">{t('bulk.modePercent')}</option>
            <option value="fixed">{t('bulk.modeFixed')}</option>
          </Select>
        </Field>
        {mode === 'percent' ? (
          <Field label={t('bulk.changePercent')} hint={t('bulk.changePercentHint')}>
            <Input type="number" value={percent} onChange={(event) => setPercent(event.target.value)} />
          </Field>
        ) : (
          <Field label={t('bulk.newPrice')}>
            <Input type="number" value={price} onChange={(event) => setPrice(event.target.value)} />
          </Field>
        )}
        <Field label={t('bulk.minStay')} hint={t('bulk.minStayHint')}>
          <Input type="number" value={minStay} onChange={(event) => setMinStay(event.target.value)} />
        </Field>
        <div className="flex items-end pb-2">
          <Checkbox
            label={t('bulk.closeDates')}
            checked={closed}
            onChange={(event) => setClosed(event.target.checked)}
          />
        </div>
      </div>
    </Modal>
  );
}

export default function RatesPage() {
  const { t } = useTranslation(['rates', 'common', 'reservations']);
  const L = useLabels();
  const [tab, setTab] = useState<'calendar' | 'plans' | 'policies'>('calendar');
  const [startOffset, setStartOffset] = useState(0);
  const [planId, setPlanId] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);

  const { data: plans } = useQuery(ratePlansQuery);
  const { data: roomTypes } = useQuery(roomTypesQuery);
  const { data: policies } = useQuery({ queryKey: ['policies'], queryFn: ratesApi.policies });

  const activePlanId = planId || plans?.[0]?.id || '';
  const from = dayIso(startOffset);

  const { data: calendar, isLoading } = useQuery({
    queryKey: ['rateCalendar', from, activePlanId],
    queryFn: () => ratesApi.calendar({ from, days: DAYS, ratePlanId: activePlanId }),
    enabled: Boolean(activePlanId),
  });

  const dayList = useMemo(() => Array.from({ length: DAYS }, (_, index) => addDays(parseISO(from), index)), [from]);

  const cellFor = (roomTypeId: string, date: string) =>
    calendar?.find((row) => row.roomTypeId === roomTypeId && row.date === date);

  const planColumns: Column<RatePlan>[] = [
    {
      key: 'name',
      header: t('reservations:detail.ratePlan'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-ink-subtle">{row.code}</p>
        </div>
      ),
    },
    {
      key: 'board',
      header: t('reservations:detail.board'),
      cell: (row) => <Badge tone={L.boardType.tone(row.boardType)}>{L.boardType.label(row.boardType)}</Badge>,
    },
    {
      key: 'adjust',
      header: t('plans.baseDifference'),
      align: 'right',
      cell: (row) => (
        <span
          className={
            row.adjustmentPercent < 0 ? 'text-success' : row.adjustmentPercent > 0 ? 'text-warning' : 'text-ink-muted'
          }
        >
          {row.adjustmentPercent > 0 ? '+' : ''}
          {row.adjustmentPercent}%
        </span>
      ),
    },
    { key: 'minStay', header: t('plans.minNights'), align: 'center', hideBelow: 'md', cell: (row) => row.minStay },
    {
      key: 'advance',
      header: t('plans.advanceBooking'),
      align: 'center',
      hideBelow: 'lg',
      cell: (row) => `${row.advanceBookingDays} ${t('common:units.day', { count: row.advanceBookingDays })}`,
    },
    {
      key: 'refund',
      header: t('plans.refund'),
      cell: (row) => (
        <Badge tone={row.isRefundable ? 'success' : 'danger'} size="sm">
          {row.isRefundable ? t('reservations:wizard.refundable') : t('reservations:wizard.nonRefundable')}
        </Badge>
      ),
    },
    {
      key: 'channels',
      header: t('plans.channels'),
      hideBelow: 'xl',
      cell: (row) => (
        <span className="text-xs text-ink-muted">{t('plans.channelCount', { count: row.channels.length })}</span>
      ),
    },
  ];

  const policyColumns: Column<CancellationPolicy>[] = [
    {
      key: 'name',
      header: t('policies.policy'),
      cell: (row) => <span className="font-medium text-ink">{row.name}</span>,
    },
    {
      key: 'desc',
      header: t('common:fields.description'),
      cell: (row) => <span className="text-sm text-ink-muted">{row.description}</span>,
    },
    {
      key: 'free',
      header: t('policies.freeCancellation'),
      align: 'right',
      cell: (row) =>
        row.freeCancellationHours
          ? t('policies.hoursBefore', { count: row.freeCancellationHours })
          : t('common:fields.none'),
    },
    {
      key: 'penalty',
      header: t('policies.penalty'),
      cell: (row) => (
        <Badge tone={row.penaltyType === 'full' ? 'danger' : row.penaltyType === 'none' ? 'success' : 'warning'}>
          {t(`policies.penaltyTypes.${row.penaltyType}`, { value: row.penaltyValue })}
        </Badge>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          tab === 'calendar' ? (
            <Button icon={<Wand2 className="size-4" />} onClick={() => setBulkOpen(true)}>
              {t('bulkUpdate')}
            </Button>
          ) : null
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'calendar', label: t('tabs.calendar') },
          { value: 'plans', label: t('tabs.plans'), count: plans?.length ?? 0 },
          { value: 'policies', label: t('tabs.policies'), count: policies?.length ?? 0 },
        ]}
      />

      {tab === 'calendar' ? (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-end sm:justify-between">
            <Field label={t('reservations:detail.ratePlan')} className="sm:w-72">
              <Select
                value={activePlanId}
                onChange={(event) => setPlanId(event.target.value)}
                options={(plans ?? []).map((plan) => ({ value: plan.id, label: `${plan.name} (${plan.code})` }))}
              />
            </Field>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={<ChevronLeft className="size-4" />}
                onClick={() => setStartOffset((v) => v - DAYS)}
              >
                {t('common:actions.previous')}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setStartOffset(0)}>
                {t('reservations:tapeChart.today')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                iconRight={<ChevronRight className="size-4" />}
                onClick={() => setStartOffset((v) => v + DAYS)}
              >
                {t('common:actions.next')}
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 7 }, (_, index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 min-w-44 border-b border-r border-line bg-surface px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('reservations:columns.roomType')}
                    </th>
                    {dayList.map((date) => {
                      const isWeekend = [0, 6].includes(date.getDay());
                      return (
                        <th
                          key={date.toISOString()}
                          className={cn(
                            'min-w-16 border-b border-r border-line px-1 py-2 text-center text-xs',
                            isWeekend ? 'bg-surface-2 text-ink' : 'text-ink-subtle',
                          )}
                        >
                          <div className="font-normal">{formatWeekday(date)}</div>
                          <div className="font-semibold tabular text-ink">{formatDayMonth(date)}</div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {(roomTypes ?? []).map((type) => (
                    <tr key={type.id}>
                      <td className="sticky left-0 z-10 border-b border-r border-line bg-surface px-3 py-2">
                        <p className="font-medium text-ink">{type.name}</p>
                        <p className="text-xs text-ink-subtle">
                          {type.roomCount} {t('common:units.room', { count: type.roomCount })}
                        </p>
                      </td>
                      {dayList.map((date) => {
                        const iso = format(date, 'yyyy-MM-dd');
                        const cell = cellFor(type.id, iso);
                        const remaining = cell ? cell.allotment - cell.booked : 0;
                        return (
                          <td
                            key={iso}
                            className={cn(
                              'border-b border-r border-line px-1 py-1.5 text-center',
                              cell?.closed && 'bg-danger-soft',
                              [0, 6].includes(date.getDay()) && !cell?.closed && 'bg-surface-2/50',
                            )}
                          >
                            <div className="text-xs font-semibold tabular text-ink">
                              {cell ? formatMoney(cell.price, 'TRY', true) : '-'}
                            </div>
                            <div
                              className={cn(
                                'mt-0.5 text-[10px] tabular',
                                remaining <= 0 ? 'text-danger' : remaining <= 3 ? 'text-warning' : 'text-ink-subtle',
                              )}
                            >
                              {remaining <= 0
                                ? t('calendar.full')
                                : `${remaining} ${t('common:units.room', { count: remaining })}`}
                            </div>
                            {cell?.minStay && cell.minStay > 1 ? (
                              <div className="text-[9px] text-ink-subtle">
                                {t('calendar.min', { count: cell.minStay })}
                              </div>
                            ) : null}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 border-t border-line px-4 py-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-danger-soft" /> {t('calendar.closed')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-surface-2" /> {t('calendar.weekend')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Percent className="size-3.5" /> {t('calendar.legendPlan')}
            </span>
          </div>
        </Card>
      ) : null}

      {tab === 'plans' ? (
        <Card className="overflow-hidden">
          <CardHeader
            title={t('tabs.plans')}
            icon={<CalendarCog className="size-4.5" />}
            description={t('plans.description')}
          />
          <DataTable columns={planColumns} rows={plans ?? []} rowKey={(row) => row.id} />
        </Card>
      ) : null}

      {tab === 'policies' ? (
        <Card className="overflow-hidden">
          <CardHeader title={t('tabs.policies')} description={t('policies.description')} />
          <DataTable columns={policyColumns} rows={policies ?? []} rowKey={(row) => row.id} />
        </Card>
      ) : null}

      <BulkUpdateModal open={bulkOpen} onClose={() => setBulkOpen(false)} ratePlanId={activePlanId} />
    </>
  );
}
