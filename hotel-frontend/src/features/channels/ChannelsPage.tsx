import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CircleAlert, Globe, Link2, RefreshCw, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';
import type { ChannelPerformance, ChannelSyncLog } from '@/types';
import { channelsApi } from '@/api/services/hr.service';
import { formatDateTime, formatMoney, formatPercent } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader, ProgressBar, Skeleton } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { MiniStat } from '@/components/common/StatCard';
import { ChartCard, SeriesBarChart } from '@/components/charts';
import { withColors } from '@/components/charts/series';

export default function ChannelsPage() {
  const { t } = useTranslation(['channels', 'common']);
  const L = useLabels();
  const queryClient = useQueryClient();

  const netSeries = useMemo(
    () =>
      withColors([
        { key: 'brut', label: t('columns.grossRevenue'), format: 'currency' as const },
        { key: 'net', label: t('chart.netAfterCommission'), format: 'currency' as const },
      ]),
    [t],
  );
  const channels = useQuery({ queryKey: ['channels'], queryFn: channelsApi.list });
  const logs = useQuery({ queryKey: ['channelLogs'], queryFn: () => channelsApi.logs() });
  const performance = useQuery({ queryKey: ['channelPerformance'], queryFn: channelsApi.performance });

  const syncMutation = useMutation({
    mutationFn: (id: string) => channelsApi.sync(id),
    onSuccess: (channel) => {
      toast.success(t('syncSuccess', { channel: channel.name }));
      void queryClient.invalidateQueries({ queryKey: ['channels'] });
      void queryClient.invalidateQueries({ queryKey: ['channelLogs'] });
    },
  });

  const connected = (channels.data ?? []).filter((channel) => channel.isConnected);
  const errors = (channels.data ?? []).filter((channel) => channel.syncStatus === 'error');
  const monthlyRevenue = connected.reduce((acc, channel) => acc + channel.monthlyRevenue, 0);
  const commissionCost = connected.reduce(
    (acc, channel) => acc + (channel.monthlyRevenue * channel.commissionRate) / 100,
    0,
  );

  const chartData = (performance.data ?? []).slice(0, 8).map((row) => ({
    name: L.bookingSource.label(row.channel),
    brut: row.grossRevenue,
    net: row.netRevenue,
  }));

  const performanceColumns: Column<ChannelPerformance>[] = [
    {
      key: 'channel',
      header: t('columns.channel'),
      cell: (row) => <span className="font-medium text-ink">{L.bookingSource.label(row.channel)}</span>,
    },
    { key: 'reservations', header: t('columns.reservations'), align: 'right', cell: (row) => row.reservations },
    { key: 'nights', header: t('columns.roomNights'), align: 'right', hideBelow: 'md', cell: (row) => row.roomNights },
    {
      key: 'gross',
      header: t('columns.grossRevenue'),
      align: 'right',
      cell: (row) => formatMoney(row.grossRevenue, 'TRY', true),
    },
    {
      key: 'commission',
      header: t('columns.commission'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => (
        <span className={row.commission > 0 ? 'text-danger' : 'text-ink-muted'}>
          {formatMoney(row.commission, 'TRY', true)}
        </span>
      ),
    },
    {
      key: 'net',
      header: t('columns.netRevenue'),
      align: 'right',
      cell: (row) => <span className="font-medium text-ink">{formatMoney(row.netRevenue, 'TRY', true)}</span>,
    },
    { key: 'adr', header: 'ADR', align: 'right', hideBelow: 'xl', cell: (row) => formatMoney(row.adr) },
    {
      key: 'netAdr',
      header: t('columns.netAdr'),
      align: 'right',
      cell: (row) => <span className="font-medium text-ink">{formatMoney(row.netAdr)}</span>,
    },
    {
      key: 'cancel',
      header: t('columns.cancellationRate'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => (
        <span
          className={cn(
            row.cancellationRate > 20 ? 'text-danger' : row.cancellationRate > 10 ? 'text-warning' : 'text-ink',
          )}
        >
          {formatPercent(row.cancellationRate, 0)}
        </span>
      ),
    },
  ];

  const logColumns: Column<ChannelSyncLog>[] = [
    { key: 'at', header: t('logs.time'), cell: (row) => formatDateTime(row.at) },
    {
      key: 'channel',
      header: t('columns.channel'),
      cell: (row) => <span className="text-ink">{row.channelName}</span>,
    },
    {
      key: 'type',
      header: t('logs.operation'),
      cell: (row) => (
        <Badge tone="neutral" size="sm">
          {t(`logs.types.${row.type}`)}
        </Badge>
      ),
    },
    {
      key: 'direction',
      header: t('logs.direction'),
      hideBelow: 'md',
      cell: (row) => (
        <span className="text-xs text-ink-muted">{row.direction === 'push' ? t('logs.push') : t('logs.pull')}</span>
      ),
    },
    {
      key: 'dates',
      header: t('logs.affectedDates'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => row.affectedDates,
    },
    {
      key: 'message',
      header: t('logs.result'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-sm text-ink-muted">{row.message}</span>,
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => {
        const tone = { success: 'success', partial: 'warning', failed: 'danger' } as const;
        return (
          <Badge tone={tone[row.status]} size="sm">
            {t(`logs.statuses.${row.status}`)}
          </Badge>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('stats.connected')}
          value={`${connected.length} / ${channels.data?.length ?? 0}`}
          icon={<Link2 className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('stats.monthlyRevenue')}
          value={formatMoney(monthlyRevenue, 'TRY', true)}
          tone="success"
          icon={<Globe className="size-4" />}
        />
        <MiniStat
          label={t('stats.commissionCost')}
          value={formatMoney(commissionCost, 'TRY', true)}
          tone="danger"
          icon={<TrendingDown className="size-4" />}
        />
        <MiniStat
          label={t('stats.syncErrors')}
          value={errors.length}
          tone={errors.length ? 'danger' : 'success'}
          icon={<CircleAlert className="size-4" />}
        />
      </div>

      {errors.length > 0 ? (
        <Card className="mb-4 border-danger/40 bg-danger-soft p-4">
          <p className="text-sm font-medium text-danger-ink">{t('errorBanner.title', { count: errors.length })}</p>
          <p className="mt-1 text-sm text-danger-ink">{t('errorBanner.description')}</p>
        </Card>
      ) : null}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {channels.isLoading
          ? Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-44 w-full" />)
          : (channels.data ?? []).map((channel) => (
              <Card key={channel.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{channel.name}</p>
                    <p className="text-xs text-ink-subtle">{t(`channelTypes.${channel.type}`)}</p>
                  </div>
                  <Badge tone={L.syncStatus.tone(channel.syncStatus)} dot>
                    {L.syncStatus.label(channel.syncStatus)}
                  </Badge>
                </div>

                {channel.syncError ? (
                  <p className="mt-2 rounded-md bg-danger-soft px-2.5 py-1.5 text-xs text-danger-ink">
                    {channel.syncError}
                  </p>
                ) : null}

                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">{t('columns.commission')}</span>
                    <span className="tabular text-ink">
                      {channel.commissionRate ? formatPercent(channel.commissionRate, 0) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">{t('card.monthlyReservations')}</span>
                    <span className="tabular text-ink">{channel.monthlyReservations}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">{t('card.monthlyRevenue')}</span>
                    <span className="tabular text-ink">{formatMoney(channel.monthlyRevenue, 'TRY', true)}</span>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-ink-subtle">
                    <span>{t('card.roomTypeMapping')}</span>
                    <span className="tabular">
                      {channel.mappedRoomTypes} / {channel.totalRoomTypes}
                    </span>
                  </div>
                  <ProgressBar
                    value={(channel.mappedRoomTypes / Math.max(1, channel.totalRoomTypes)) * 100}
                    tone={channel.mappedRoomTypes === channel.totalRoomTypes ? 'success' : 'warning'}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] text-ink-subtle">
                    {channel.lastSyncAt
                      ? t('card.lastSync', { date: formatDateTime(channel.lastSyncAt) })
                      : t('card.neverSynced')}
                  </span>
                  <Button
                    size="xs"
                    variant="outline"
                    icon={<RefreshCw className="size-3.5" />}
                    disabled={!channel.isConnected}
                    loading={syncMutation.isPending && syncMutation.variables === channel.id}
                    onClick={() => syncMutation.mutate(channel.id)}
                  >
                    {t('card.sync')}
                  </Button>
                </div>
              </Card>
            ))}
      </div>

      <div className="mb-4">
        <ChartCard
          title={t('chart.title')}
          description={t('chart.description')}
          series={netSeries}
          data={chartData}
          labelKey="name"
          height={300}
        >
          <SeriesBarChart data={chartData} series={netSeries} labelKey="name" layout="vertical" />
        </ChartCard>
      </div>

      <Card className="mb-4 overflow-hidden">
        <CardHeader title={t('performance.title')} description={t('performance.description')} />
        <DataTable
          columns={performanceColumns}
          rows={performance.data ?? []}
          loading={performance.isLoading}
          rowKey={(row) => row.channel}
          dense
        />
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title={t('logs.title')} description={t('logs.description')} />
        <DataTable
          columns={logColumns}
          rows={(logs.data ?? []).slice(0, 25)}
          loading={logs.isLoading}
          rowKey={(row) => row.id}
          dense
        />
      </Card>
    </>
  );
}
